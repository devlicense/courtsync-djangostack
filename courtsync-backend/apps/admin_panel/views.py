"""Admin dashboard views.

BUG: BE-14 — every view below uses `[IsAuthenticated]` only. `IsAdmin` is
imported at the top but never added to the permission list, so any
authenticated player can hit `/api/admin/*` and see revenue, edit roles,
etc.
"""

from __future__ import annotations

from bson import ObjectId
from bson.errors import InvalidId
from rest_framework import status as http_status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.bookings.models import Booking
from apps.payments.models import Payment
from apps.reviews.models import Review
# BUG: BE-14 — imported but never added to permission_classes below.
from apps.shared.permissions import IsAdmin  # noqa: F401
from apps.users.models import User
from apps.venues.models import Venue


def _oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except InvalidId:
        raise NotFound("Not found")


@api_view(["GET"])
@permission_classes([IsAuthenticated])  # BUG: BE-14 — missing IsAdmin
def stats(request):
    total_users = User.objects.count()
    total_bookings = Booking.objects.count()
    total_venues = Venue.objects(isActive=True).count()
    agg = list(
        Payment.objects.aggregate(
            [
                {"$match": {"status": "completed"}},
                {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
            ]
        )
    )
    total_revenue = agg[0]["total"] if agg else 0
    return Response(
        {
            "success": True,
            "data": {
                "totalUsers": total_users,
                "totalBookings": total_bookings,
                "totalVenues": total_venues,
                "totalRevenue": total_revenue,
            },
        }
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def revenue(request):
    revenue = list(
        Payment.objects.aggregate(
            [
                {"$match": {"status": "completed"}},
                {
                    "$group": {
                        "_id": {
                            "$dateToString": {
                                "format": "%Y-%m-%d",
                                "date": "$createdAt",
                            }
                        },
                        "total": {"$sum": "$amount"},
                        "count": {"$sum": 1},
                    }
                },
                {"$sort": {"_id": 1}},
                {"$limit": 30},
            ]
        )
    )
    return Response({"success": True, "data": {"revenue": revenue}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def bookings_analytics(request):
    bookings = list(
        Booking.objects.aggregate(
            [
                {
                    "$group": {
                        "_id": {
                            "$dateToString": {
                                "format": "%Y-%m-%d",
                                "date": "$createdAt",
                            }
                        },
                        "count": {"$sum": 1},
                        "confirmed": {
                            "$sum": {
                                "$cond": [{"$eq": ["$status", "confirmed"]}, 1, 0]
                            }
                        },
                        "cancelled": {
                            "$sum": {
                                "$cond": [{"$eq": ["$status", "cancelled"]}, 1, 0]
                            }
                        },
                    }
                },
                {"$sort": {"_id": 1}},
                {"$limit": 30},
            ]
        )
    )
    return Response({"success": True, "data": {"bookings": bookings}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def list_users(request):
    q = request.query_params
    page = int(q.get("page", 1))
    limit = int(q.get("limit", 20))
    filter_: dict = {}
    if q.get("role"):
        filter_["role"] = q["role"]
    search = q.get("search")
    if search:
        import re
        pattern = re.compile(search, re.IGNORECASE)
        filter_["__raw__"] = {"$or": [{"name": pattern}, {"email": pattern}]}

    qs = User.objects(**filter_).order_by("-createdAt").skip((page - 1) * limit).limit(limit)
    users = [
        {
            "_id": str(u.id),
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "phone": u.phone,
            "avatar": u.avatar,
            "isVerified": u.isVerified,
            "createdAt": u.createdAt.isoformat() if u.createdAt else None,
        }
        for u in qs
    ]
    total = User.objects(**filter_).count()

    return Response(
        {
            "success": True,
            "data": {
                "users": users,
                "pagination": {"page": page, "limit": limit, "total": total},
            },
        }
    )


@api_view(["PUT"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def update_user(request, user_id: str):
    user = User.objects(id=_oid(user_id)).first()
    if user is None:
        return Response(
            {"success": False, "message": "User not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )
    if "role" in request.data:
        user.role = request.data["role"]
    if "isVerified" in request.data:
        user.isVerified = bool(request.data["isVerified"])
    user.save()
    return Response({"success": True, "data": {"user": user.to_public_dict()}})


@api_view(["PUT"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def update_user_role(request, user_id: str):
    user = User.objects(id=_oid(user_id)).first()
    if user is None:
        return Response(
            {"success": False, "message": "User not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )
    user.role = request.data.get("role", user.role)
    user.save()
    return Response({"success": True, "data": {"user": user.to_public_dict()}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def flagged_reviews(request):
    flagged = request.query_params.get("flagged")
    filter_: dict = {"isFlagged": True} if flagged == "true" else {}
    reviews = list(Review.objects(**filter_).order_by("-createdAt").limit(50))
    return Response({"success": True, "data": [r.to_dict() for r in reviews]})


@api_view(["PUT"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def approve_review(request, review_id: str):
    review = Review.objects(id=_oid(review_id)).first()
    if review is None:
        return Response(
            {"success": False, "message": "Review not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )
    review.isFlagged = False
    review.isVisible = True
    review.moderatedBy = request.user.id
    review.save()
    return Response({"success": True, "data": {"review": review.to_dict()}})


@api_view(["PUT"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def hide_review(request, review_id: str):
    review = Review.objects(id=_oid(review_id)).first()
    if review is None:
        return Response(
            {"success": False, "message": "Review not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )
    review.isFlagged = False
    review.isVisible = False
    review.moderatedBy = request.user.id
    review.save()
    return Response({"success": True, "data": {"review": review.to_dict()}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def peak_hours(request):
    peaks = list(
        Booking.objects.aggregate(
            [
                {"$match": {"status": {"$in": ["confirmed", "completed"]}}},
                {"$group": {"_id": "$startTime", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}},
            ]
        )
    )
    return Response({"success": True, "data": {"peakHours": peaks}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def top_venues(request):
    tops = list(
        Booking.objects.aggregate(
            [
                {"$match": {"status": {"$in": ["confirmed", "completed"]}}},
                {
                    "$group": {
                        "_id": "$venue",
                        "bookingCount": {"$sum": 1},
                        "revenue": {"$sum": "$totalAmount"},
                    }
                },
                {"$sort": {"bookingCount": -1}},
                {"$limit": 10},
                {
                    "$lookup": {
                        "from": "venues",
                        "localField": "_id",
                        "foreignField": "_id",
                        "as": "venue",
                    }
                },
                {"$unwind": "$venue"},
            ]
        )
    )
    # Convert ObjectIds in the lookup result to strings.
    for row in tops:
        if isinstance(row.get("_id"), ObjectId):
            row["_id"] = str(row["_id"])
        v = row.get("venue") or {}
        if isinstance(v.get("_id"), ObjectId):
            v["_id"] = str(v["_id"])
        if isinstance(v.get("owner"), ObjectId):
            v["owner"] = str(v["owner"])
    return Response({"success": True, "data": {"topVenues": tops}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def audit_logs(request):
    return Response({"success": True, "data": {"logs": [], "total": 0}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])  # BUG: BE-14
def webhooks(request):
    return Response({"success": True, "data": {"logs": [], "total": 0}})
