"""Booking views.

Intentional bugs:
  * BE-09 — the slot is marked 'booked' BEFORE the booking is actually
    created. If booking creation fails, the slot is already locked out.
  * BE-10 — lives in the model (missing compound unique index).
  * BE-12 — cancel sets `refundAmount = totalAmount` / `refundPercentage = 100`
    unconditionally. `calculate_refund` lives in
    `apps/shared/utils/pricing.py` and is imported here but never called.
  * BE-19 — no waitlist on cancel. When a slot frees up, no notification is
    sent to anyone who was watching it. (No waitlist app at all.)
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

# BUG: BE-12 — imported but never called; cancel still hardcodes 100% refund.
from apps.shared.utils import calculate_refund  # noqa: F401
from apps.shared.utils import send_email

from .models import Booking
from .serializers import (
    BookingCancelSerializer,
    BookingCreateSerializer,
    RecurringBookingSerializer,
)


def _oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except InvalidId:
        raise NotFound("Not found")


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def bookings_root(request):
    if request.method == "POST":
        return _create_booking(request)
    return _list_bookings(request)


def _list_bookings(request):
    q = request.query_params
    page = int(q.get("page", 1))
    limit = int(q.get("limit", 10))
    filter_: dict = {"user": request.user.id}
    if q.get("status"):
        filter_["status"] = q["status"]
    bookings = list(
        Booking.objects(**filter_)
        .order_by("-createdAt")
        .skip((page - 1) * limit)
        .limit(limit)
    )
    total = Booking.objects(**filter_).count()
    return Response(
        {
            "success": True,
            "data": {
                "bookings": [b.to_dict() for b in bookings],
                "pagination": {"page": page, "limit": limit, "total": total},
            },
        }
    )


def _create_booking(request):
    from apps.mock.models import MockEmail  # noqa: F401 — avoid lazy import issues
    from apps.notifications.models import Notification
    from apps.slots.models import Slot

    serializer = BookingCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    slot = Slot.objects(id=_oid(data["slotId"])).first()
    if slot is None:
        return Response(
            {"success": False, "message": "Slot not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    # BUG: BE-09 — flip the slot to 'booked' before the booking insert. If
    # the insert fails downstream, the slot is stranded.
    slot.status = "booked"
    slot.save()

    booking = Booking(
        user=request.user.id,
        venue=_oid(data.get("venueId")) if data.get("venueId") else slot.venue,
        court=_oid(data.get("courtId")) if data.get("courtId") else slot.court,
        slot=slot.id,
        status="pending",
        totalAmount=slot.price,
        bookingDate=slot.date,
        startTime=slot.startTime,
        endTime=slot.endTime,
        notes=data.get("notes", ""),
    )
    booking.save()

    send_email(
        to=request.user.email,
        subject="Booking Confirmation - CourtSync",
        body=f"Your booking for {slot.date} at {slot.startTime} has been created.",
        type="booking_confirmation",
        metadata={"bookingId": str(booking.id)},
    )

    Notification(
        user=request.user.id,
        type="booking_confirmed",
        title="Booking Created",
        message=f"Your booking for {slot.date} at {slot.startTime} has been created.",
        metadata={"bookingId": str(booking.id)},
    ).save()

    return Response(
        {"success": True, "data": {"booking": booking.to_dict()}},
        status=http_status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def booking_detail(request, booking_id: str):
    booking = Booking.objects(id=_oid(booking_id)).first()
    if booking is None:
        return Response(
            {"success": False, "message": "Booking not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )
    if booking.user != request.user.id and request.user.role != "admin":
        return Response(
            {"success": False, "message": "Not authorized"},
            status=http_status.HTTP_403_FORBIDDEN,
        )
    return Response({"success": True, "data": {"booking": booking.to_dict()}})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def cancel_booking(request, booking_id: str):
    from apps.notifications.models import Notification
    from apps.slots.models import Slot

    booking = Booking.objects(id=_oid(booking_id)).first()
    if booking is None:
        return Response(
            {"success": False, "message": "Booking not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    if booking.user != request.user.id:
        return Response(
            {"success": False, "message": "Not authorized"},
            status=http_status.HTTP_403_FORBIDDEN,
        )

    if booking.status in ("cancelled", "completed"):
        return Response(
            {"success": False, "message": "Booking cannot be cancelled"},
            status=http_status.HTTP_400_BAD_REQUEST,
        )

    serializer = BookingCancelSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    booking.status = "cancelled"
    booking.cancellationReason = serializer.validated_data.get("reason", "")
    # BUG: BE-12 — always refunds 100%. Should call
    # `calculate_refund(booking.totalAmount, booking.bookingDate, booking.startTime)`
    # and use its returned `refund_amount` / `refund_percentage`.
    booking.refundAmount = booking.totalAmount
    booking.refundPercentage = 100
    booking.save()

    # Release the slot.
    slot = Slot.objects(id=booking.slot).first()
    if slot is not None:
        slot.status = "available"
        slot.lockedBy = None
        slot.lockedAt = None
        slot.lockExpiresAt = None
        slot.save()
        # BUG: BE-19 — no waitlist. Anyone who would have wanted this slot
        # gets no notification. There's no Waitlist model anywhere.

    Notification(
        user=request.user.id,
        type="booking_cancelled",
        title="Booking Cancelled",
        message=f"Your booking has been cancelled. Refund: ₹{booking.refundAmount}",
        metadata={"bookingId": str(booking.id)},
    ).save()

    send_email(
        to=request.user.email,
        subject="Booking Cancelled - CourtSync",
        body=(
            f"Your booking for {booking.bookingDate} has been cancelled. "
            f"Refund of ₹{booking.refundAmount} will be processed."
        ),
        type="booking_cancellation",
        metadata={"bookingId": str(booking.id)},
    )

    return Response({"success": True, "data": {"booking": booking.to_dict()}})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def recurring_booking(request):
    from apps.slots.models import Slot

    serializer = RecurringBookingSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    source_slot = Slot.objects(id=_oid(data["slotId"])).first()
    if source_slot is None:
        return Response(
            {"success": False, "message": "Slot not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    created: list[Booking] = []
    for i in range(data["weeks"]):
        base_date = datetime.fromisoformat(source_slot.date)
        new_date = (base_date + timedelta(days=7 * i)).date().isoformat()

        slot = Slot.objects(
            court=source_slot.court,
            date=new_date,
            startTime=source_slot.startTime,
        ).first()

        if slot is None:
            slot = Slot(
                court=source_slot.court,
                venue=source_slot.venue,
                date=new_date,
                startTime=source_slot.startTime,
                endTime=source_slot.endTime,
                price=source_slot.price,
                basePrice=source_slot.basePrice,
                status="booked",
            )
            slot.save()
        elif slot.status != "available":
            continue
        else:
            slot.status = "booked"
            slot.save()

        booking = Booking(
            user=request.user.id,
            venue=source_slot.venue,
            court=source_slot.court,
            slot=slot.id,
            status="confirmed",
            totalAmount=slot.price,
            bookingDate=new_date,
            startTime=source_slot.startTime,
            endTime=source_slot.endTime,
            isRecurring=True,
            recurringWeeks=data["weeks"],
            recurringDay=data.get("dayOfWeek"),
            parentBooking=created[0].id if created else None,
        )
        booking.save()
        created.append(booking)

    return Response(
        {
            "success": True,
            "data": {"bookings": [b.to_dict() for b in created], "count": len(created)},
        },
        status=http_status.HTTP_201_CREATED,
    )
