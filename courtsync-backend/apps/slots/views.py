"""Slot views.

Intentional bugs:
  * BE-04 — lives in `apps/shared/utils/slot_generator.py`.
  * BE-07 — `POST /:slotId/lock` has a race window: the status check and the
    update are two separate operations instead of one atomic
    `find_and_modify(status='available' -> 'locked')`.
"""

from __future__ import annotations

from datetime import datetime, timedelta

from bson import ObjectId
from bson.errors import InvalidId
from rest_framework import status as http_status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.shared.permissions import IsOwner
from apps.shared.utils import generate_slots as gen_slots

from .models import Slot
from .serializers import GenerateSlotsSerializer


def _oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except InvalidId:
        raise NotFound("Not found")


@api_view(["GET"])
def slots_by_court(request, court_id: str):
    date = request.query_params.get("date")
    if not date:
        return Response(
            {"success": False, "message": "Date query parameter is required"},
            status=http_status.HTTP_400_BAD_REQUEST,
        )
    slots = list(Slot.objects(court=_oid(court_id), date=date).order_by("startTime"))
    return Response({"success": True, "data": {"slots": [s.to_dict() for s in slots]}})


@api_view(["GET"])
def slots_by_venue(request, venue_id: str):
    q = request.query_params
    start_date = q.get("startDate")
    end_date = q.get("endDate")
    if not start_date:
        return Response(
            {"success": False, "message": "startDate is required"},
            status=http_status.HTTP_400_BAD_REQUEST,
        )
    filter_: dict = {"venue": _oid(venue_id), "date__gte": start_date}
    if end_date:
        filter_["date__lte"] = end_date
    slots = list(Slot.objects(**filter_).order_by("date", "startTime"))
    return Response({"success": True, "data": {"slots": [s.to_dict() for s in slots]}})


@api_view(["POST"])
@permission_classes([IsAuthenticated, IsOwner])
def generate_slots(request):
    from apps.courts.models import Court
    from apps.venues.models import Venue

    serializer = GenerateSlotsSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    court = Court.objects(id=_oid(data["courtId"])).first()
    if court is None:
        return Response(
            {"success": False, "message": "Court not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )
    venue = Venue.objects(id=court.venue).first()
    if venue is None:
        return Response(
            {"success": False, "message": "Venue not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    raw = gen_slots(court, venue, data["startDate"], data["endDate"], data.get("duration", 60))
    created: list[Slot] = []
    for s in raw:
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
        status=http_status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def lock_slot(request, slot_id: str):
    slot = Slot.objects(id=_oid(slot_id)).first()
    if slot is None:
        return Response(
            {"success": False, "message": "Slot not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    # BUG: BE-07 — classic read-then-update race. Two users can both see
    # `status == 'available'` and both write `status='locked'`. The fix is
    # an atomic `Slot.objects(id=..., status='available').update_one(...)`
    # and a count check on the result.
    if slot.status != "available":
        return Response(
            {"success": False, "message": "Slot is not available"},
            status=http_status.HTTP_409_CONFLICT,
        )

    slot.status = "locked"
    slot.lockedBy = request.user.id
    slot.lockedAt = datetime.utcnow()
    slot.lockExpiresAt = datetime.utcnow() + timedelta(minutes=5)
    slot.save()

    return Response(
        {
            "success": True,
            "data": {"slot": slot.to_dict(), "lockExpiresAt": slot.lockExpiresAt.isoformat()},
        }
    )
