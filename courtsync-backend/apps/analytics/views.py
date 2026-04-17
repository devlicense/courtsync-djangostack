"""Owner analytics views. Port of `analytics.routes.js`."""

from __future__ import annotations

from bson import ObjectId
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.bookings.models import Booking
from apps.payments.models import Payment
from apps.slots.models import Slot
from apps.venues.models import Venue


def _owner_venue_ids(user_id: ObjectId) -> list:
    return [v.id for v in Venue.objects(owner=user_id)]


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def owner_revenue(request):
    venue_ids = _owner_venue_ids(request.user.id)
    revenue = list(
        Payment.objects.aggregate(
            [
                {
                    "$lookup": {
                        "from": "bookings",
                        "localField": "booking",
                        "foreignField": "_id",
                        "as": "booking",
                    }
                },
                {"$unwind": "$booking"},
                {
                    "$match": {
                        "booking.venue": {"$in": venue_ids},
                        "status": "completed",
                    }
                },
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
    total_revenue = sum(r["total"] for r in revenue)
    return Response({"success": True, "data": {"revenue": revenue, "totalRevenue": total_revenue}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def owner_bookings(request):
    venue_ids = _owner_venue_ids(request.user.id)
    bookings = list(
        Booking.objects.aggregate(
            [
                {"$match": {"venue": {"$in": venue_ids}}},
                {
                    "$group": {
                        "_id": {
                            "$dateToString": {
                                "format": "%Y-%m-%d",
                                "date": "$createdAt",
                            }
                        },
                        "count": {"$sum": 1},
                    }
                },
                {"$sort": {"_id": 1}},
                {"$limit": 30},
            ]
        )
    )
    return Response({"success": True, "data": {"bookings": bookings}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def owner_peak_hours(request):
    venue_ids = _owner_venue_ids(request.user.id)
    peaks = list(
        Booking.objects.aggregate(
            [
                {
                    "$match": {
                        "venue": {"$in": venue_ids},
                        "status": {"$in": ["confirmed", "completed"]},
                    }
                },
                {
                    "$group": {
                        "_id": {
                            "hour": "$startTime",
                            "day": {"$dayOfWeek": "$createdAt"},
                        },
                        "count": {"$sum": 1},
                    }
                },
                {"$sort": {"count": -1}},
            ]
        )
    )
    return Response({"success": True, "data": {"peakHours": peaks}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def owner_occupancy(request):
    venue_ids = _owner_venue_ids(request.user.id)
    total_slots = Slot.objects(venue__in=venue_ids).count()
    booked_slots = Slot.objects(venue__in=venue_ids, status="booked").count()
    rate = round(booked_slots / total_slots * 100, 1) if total_slots else 0
    return Response(
        {
            "success": True,
            "data": {
                "totalSlots": total_slots,
                "bookedSlots": booked_slots,
                "occupancyRate": rate,
            },
        }
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def owner_venues(request):
    venues = list(Venue.objects(owner=request.user.id, isActive=True))
    return Response({"success": True, "data": {"venues": [v.to_dict() for v in venues]}})
