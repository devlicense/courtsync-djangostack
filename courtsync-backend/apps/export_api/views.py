"""Receipt PDF + bulk CSV upload.

We keep the receipt endpoint simple — returning a plaintext "PDF" stub rather
than pulling in reportlab as a hard dependency. Students can swap it for a
real PDF generator if they want.
"""

from __future__ import annotations

from bson import ObjectId
from bson.errors import InvalidId
from django.http import HttpResponse
from rest_framework import status as http_status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.bookings.models import Booking


def _oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except InvalidId:
        raise NotFound("Not found")


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def receipt(request, booking_id: str):
    booking = Booking.objects(id=_oid(booking_id)).first()
    if booking is None:
        return Response(
            {"success": False, "message": "Booking not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    lines = [
        "CourtSync — Booking Receipt",
        "",
        f"Booking ID: {booking.id}",
        f"Date:       {booking.bookingDate}",
        f"Time:       {booking.startTime} - {booking.endTime}",
        f"Amount:     {booking.totalAmount}",
        f"Status:     {booking.status}",
    ]
    body = "\n".join(lines).encode()

    response = HttpResponse(body, content_type="application/pdf")
    response["Content-Disposition"] = f"attachment; filename=receipt-{booking.id}.pdf"
    return response


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def bulk_upload(request):
    # Stub endpoint — the MERN version is also a stub.
    return Response(
        {
            "success": True,
            "message": "Upload received",
            "data": {"processed": 0, "errors": []},
        }
    )
