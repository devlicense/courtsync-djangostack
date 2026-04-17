"""Venue views.

Intentional bugs:
  * BE-02 — POST/PUT/DELETE `/api/venues` have only `IsAuthenticated`; the
    `IsOwner` and `IsOwnerOfVenue` classes are imported but never applied.
    Any logged-in user can create/edit/delete any venue.
  * BE-05 — the `city` filter is hardcoded to `'Mumbai'` regardless of the
    query string.
  * BE-06 — venue detail + reviews endpoints include flagged / hidden
    reviews in the average rating.
  * BE-08 — `name` search uses raw user input as a regex pattern.
  * BE-17 — skip/limit only, no cursor pagination.
"""

from __future__ import annotations

from datetime import date, timedelta
from math import ceil

from bson import ObjectId
from bson.errors import InvalidId
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

# BUG: BE-02 — these are imported but deliberately NOT wired into the views
# below. The idiomatic fix is to add them to the @permission_classes lists.
from apps.shared.permissions import IsOwner, IsOwnerOfVenue  # noqa: F401
from apps.shared.utils import generate_slots

from .models import Address, OperatingHours, Venue
from .serializers import VenueCreateSerializer, VenueUpdateSerializer


def _oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except InvalidId:
        from rest_framework.exceptions import NotFound
        raise NotFound("Not found")


# ─── List / Create — /api/venues ──────────────────────────

@api_view(["GET", "POST"])
@permission_classes([])  # both methods handled below; POST checks auth manually
def venues_root(request):
    if request.method == "POST":
        return _create_venue(request)
    return _list_venues(request)


def _list_venues(request):
    q = request.query_params
    filter_: dict = {"isActive": True}

    search = q.get("search")
    if search:
        # BUG: BE-08 — raw user input passed as a MongoDB $regex without
        # escaping.
        filter_["name"] = {"$regex": search, "$options": "i"}

    city = q.get("city")
    if city:
        # BUG: BE-05 — hardcoded to 'Mumbai', ignoring the supplied city.
        filter_["address.city"] = "Mumbai"

    min_price = q.get("minPrice")
    max_price = q.get("maxPrice")
    if min_price or max_price:
        bp: dict = {}
        if min_price:
            bp["$gte"] = float(min_price)
        if max_price:
            bp["$lte"] = float(max_price)
        filter_["basePrice"] = bp

    amenities = q.get("amenities")
    if amenities:
        filter_["amenities"] = {"$all": amenities.split(",")}

    page = int(q.get("page", 1))
    limit = int(q.get("limit", 10))
    sort = q.get("sort", "-createdAt")

    # BUG: BE-17 — skip/limit pagination only; no cursor option.
    skip = (page - 1) * limit
    queryset = Venue.objects(__raw__=filter_).order_by(sort).skip(skip).limit(limit)
    total = Venue.objects(__raw__=filter_).count()

    venues = [v.to_dict() for v in queryset]

    return Response(
        {
            "success": True,
            "data": {
                "venues": venues,
                "pagination": {
                    "page": page,
                    "limit": limit,
                    "total": total,
                    "pages": ceil(total / limit) if limit else 0,
                },
            },
        }
    )


def _create_venue(request):
    # BUG: BE-02 — should check `IsOwner` or `IsAdmin`. Only checking auth.
    if not getattr(request.user, "is_authenticated", False):
        return Response(
            {"success": False, "message": "Not authenticated"},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    serializer = VenueCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    addr_data = data.pop("address")
    hours_data = data.pop("operatingHours", None)

    venue = Venue(
        owner=request.user.id,
        address=Address(**addr_data),
        operatingHours=OperatingHours(**hours_data) if hours_data else OperatingHours(),
        **data,
    )
    venue.save()
    return Response(
        {"success": True, "data": {"venue": venue.to_dict()}},
        status=status.HTTP_201_CREATED,
    )


# ─── Retrieve / Update / Delete — /api/venues/:id ─────────

@api_view(["GET", "PUT", "DELETE"])
@permission_classes([])
def venue_detail(request, venue_id: str):
    if request.method == "PUT":
        return _update_venue(request, venue_id)
    if request.method == "DELETE":
        return _delete_venue(request, venue_id)
    return _get_venue(request, venue_id)


def _get_venue(request, venue_id: str):
    from apps.courts.models import Court
    from apps.reviews.models import Review

    venue = Venue.objects(id=_oid(venue_id)).first()
    if venue is None:
        return Response(
            {"success": False, "message": "Venue not found"},
            status=status.HTTP_404_NOT_FOUND,
        )

    # BUG: BE-06 — includes flagged & hidden reviews in avg/list.
    all_reviews = Review.objects(venue=venue.id)
    total = all_reviews.count()
    avg = (sum(r.rating for r in all_reviews) / total) if total else 0

    recent = list(Review.objects(venue=venue.id).order_by("-createdAt").limit(10))

    venue.avgRating = avg
    venue.totalReviews = total
    venue.save()

    courts = list(Court.objects(venue=venue.id, isActive=True))

    return Response(
        {
            "success": True,
            "data": {
                "venue": venue.to_dict(),
                "reviews": [r.to_dict() for r in recent],
                "courts": [c.to_dict() for c in courts],
            },
        }
    )


def _update_venue(request, venue_id: str):
    # BUG: BE-02 — no IsOwner/IsOwnerOfVenue check; any auth'd user can edit.
    if not getattr(request.user, "is_authenticated", False):
        return Response(
            {"success": False, "message": "Not authenticated"},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    venue = Venue.objects(id=_oid(venue_id)).first()
    if venue is None:
        return Response(
            {"success": False, "message": "Venue not found"},
            status=status.HTTP_404_NOT_FOUND,
        )

    serializer = VenueUpdateSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    if "address" in data:
        addr = data.pop("address")
        venue.address = Address(**addr)
    if "operatingHours" in data:
        hours = data.pop("operatingHours")
        venue.operatingHours = OperatingHours(**hours)
    for field, value in data.items():
        setattr(venue, field, value)
    venue.save()

    return Response({"success": True, "data": {"venue": venue.to_dict()}})


def _delete_venue(request, venue_id: str):
    # BUG: BE-02 — no owner check.
    if not getattr(request.user, "is_authenticated", False):
        return Response(
            {"success": False, "message": "Not authenticated"},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    venue = Venue.objects(id=_oid(venue_id)).first()
    if venue is None:
        return Response(
            {"success": False, "message": "Venue not found"},
            status=status.HTTP_404_NOT_FOUND,
        )
    venue.isActive = False
    venue.save()
    return Response({"success": True, "message": "Venue deactivated"})


# ─── Photos ───────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser])
def upload_photos(request, venue_id: str):
    venue = Venue.objects(id=_oid(venue_id)).first()
    if venue is None:
        return Response(
            {"success": False, "message": "Venue not found"},
            status=status.HTTP_404_NOT_FOUND,
        )
    files = request.FILES.getlist("photos")
    venue.photos.extend([f.name for f in files])
    venue.save()
    return Response({"success": True, "data": {"photos": list(venue.photos)}})


# ─── Nested court routes ──────────────────────────────────

@api_view(["GET", "POST"])
def venue_courts(request, venue_id: str):
    if request.method == "POST":
        return _add_venue_court(request, venue_id)
    return _list_venue_courts(request, venue_id)


def _list_venue_courts(request, venue_id: str):
    from apps.courts.models import Court

    courts = list(Court.objects(venue=_oid(venue_id), isActive=True))
    return Response({"success": True, "data": [c.to_dict() for c in courts]})


def _add_venue_court(request, venue_id: str):
    from apps.courts.models import Court
    from apps.courts.serializers import CourtCreateSerializer

    if not getattr(request.user, "is_authenticated", False):
        return Response(
            {"success": False, "message": "Not authenticated"},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    serializer = CourtCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    court = Court(venue=_oid(venue_id), **serializer.validated_data)
    court.save()
    return Response(
        {"success": True, "data": {"court": court.to_dict()}},
        status=status.HTTP_201_CREATED,
    )


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_venue_court(request, venue_id: str, court_id: str):
    from apps.courts.models import Court

    court = Court.objects(id=_oid(court_id)).first()
    if court is None:
        return Response(
            {"success": False, "message": "Court not found"},
            status=status.HTTP_404_NOT_FOUND,
        )
    court.isActive = False
    court.save()
    return Response({"success": True, "message": "Court deactivated"})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def generate_venue_slots(request, venue_id: str):
    from apps.courts.models import Court
    from apps.slots.models import Slot

    venue = Venue.objects(id=_oid(venue_id)).first()
    if venue is None:
        return Response(
            {"success": False, "message": "Venue not found"},
            status=status.HTTP_404_NOT_FOUND,
        )

    courts = list(Court.objects(venue=venue.id, isActive=True))
    if not courts:
        return Response(
            {"success": False, "message": "No courts found for this venue"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    today = date.today()
    start_date = today.isoformat()
    end_date = (today + timedelta(days=7)).isoformat()

    all_slots: list[dict] = []
    for court in courts:
        all_slots.extend(generate_slots(court, venue, start_date, end_date))

    created: list[Slot] = []
    for s in all_slots:
        slot = Slot(
            court=s["court"],
            venue=s["venue"],
            date=s["date"],
            startTime=s["start_time"],
            endTime=s["end_time"],
            price=s["price"],
            basePrice=s["base_price"],
            status=s["status"],
        )
        slot.save()
        created.append(slot)

    return Response(
        {
            "success": True,
            "data": {"slots": [s.to_dict() for s in created], "count": len(created)},
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
def venue_reviews(request, venue_id: str):
    from apps.reviews.models import Review

    q = request.query_params
    page = int(q.get("page", 1))
    limit = int(q.get("limit", 20))
    vid = _oid(venue_id)

    reviews = list(
        Review.objects(venue=vid)
        .order_by("-createdAt")
        .skip((page - 1) * limit)
        .limit(limit)
    )

    # BUG: BE-06 — includes flagged & hidden reviews in the avg.
    all_reviews = list(Review.objects(venue=vid))
    total = len(all_reviews)
    avg = sum(r.rating for r in all_reviews) / total if total else 0

    return Response(
        {
            "success": True,
            "data": {
                "reviews": [r.to_dict() for r in reviews],
                "avgRating": round(avg * 10) / 10,
                "total": total,
                "pagination": {"page": page, "limit": limit, "total": total},
            },
        }
    )
