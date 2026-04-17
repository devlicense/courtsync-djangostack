"""Payment views.

Intentional bugs:
  * BE-13 — `POST /verify` ignores the HMAC signature. `verify_signature` is
    imported but not called. A forged signature is accepted.
  * BE-15 — `POST /webhook` has no signature check at all. Anyone on the
    internet can mark any order as 'completed'.
  * BE-21 — `POST /:id/refund` doesn't check `amount <= payment.amount`, so
    a caller can refund more than they paid.
"""

from __future__ import annotations

import math
import secrets
from datetime import datetime, timedelta
from math import ceil

from bson import ObjectId
from bson.errors import InvalidId
from rest_framework import status as http_status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.bookings.models import Booking
# BUG: BE-13 — imported but never called on /verify.
from apps.shared.utils import send_email, verify_signature  # noqa: F401

from .models import Payment, SplitParticipant, SplitPayment
from .serializers import (
    CreateOrderSerializer,
    RefundSerializer,
    SplitPaymentSerializer,
    VerifyPaymentSerializer,
    WebhookSerializer,
)


def _oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except InvalidId:
        raise NotFound("Not found")


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_order(request):
    serializer = CreateOrderSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    booking = Booking.objects(id=_oid(data["bookingId"])).first()
    if booking is None:
        return Response(
            {"success": False, "message": "Booking not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    order_id = f"order_{secrets.token_hex(16)}"
    payment = Payment(
        booking=booking.id,
        user=request.user.id,
        amount=booking.totalAmount,
        method=data.get("method") or "card",
        gatewayOrderId=order_id,
        status="pending",
    )
    payment.save()

    return Response(
        {
            "success": True,
            "data": {
                "orderId": order_id,
                "amount": booking.totalAmount,
                "currency": "INR",
                "paymentId": str(payment.id),
            },
        },
        status=http_status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def verify_payment(request):
    from apps.notifications.models import Notification

    serializer = VerifyPaymentSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    payment = Payment.objects(gatewayOrderId=data["gateway_order_id"]).first()
    if payment is None:
        return Response(
            {"success": False, "message": "Payment not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    # BUG: BE-13 — no signature verification. Should call
    # `verify_signature(data['gateway_order_id'], data['gateway_payment_id'], data['gateway_signature'])`
    # and 400 on mismatch.
    payment.status = "completed"
    payment.gatewayPaymentId = data["gateway_payment_id"]
    payment.gatewaySignature = data["gateway_signature"]
    payment.save()

    Booking.objects(id=payment.booking).update_one(
        set__status="confirmed",
        set__paymentStatus="paid",
    )

    Notification(
        user=request.user.id,
        type="payment_success",
        title="Payment Successful",
        message=f"Payment of ₹{payment.amount} completed successfully.",
        metadata={"paymentId": str(payment.id)},
    ).save()

    send_email(
        to=request.user.email,
        subject="Payment Confirmation - CourtSync",
        body=f"Your payment of ₹{payment.amount} has been confirmed.",
        type="payment_receipt",
        metadata={"paymentId": str(payment.id)},
    )

    return Response({"success": True, "data": {"payment": payment.to_dict()}})


@api_view(["POST"])
def webhook(request):
    # BUG: BE-15 — webhook accepts any JSON body with no HMAC / secret
    # header check. A random attacker can mark payments 'completed'.
    serializer = WebhookSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    payment = Payment.objects(gatewayOrderId=data["order_id"]).first()
    if payment is None:
        return Response(
            {"success": False, "message": "Payment not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    payment.status = "completed" if data["status"] == "success" else "failed"
    payment.gatewayPaymentId = data["payment_id"]
    payment.save()

    if data["status"] == "success":
        Booking.objects(id=payment.booking).update_one(
            set__status="confirmed",
            set__paymentStatus="paid",
        )

    return Response({"success": True, "message": "Webhook processed"})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def refund(request, payment_id: str):
    payment = Payment.objects(id=_oid(payment_id)).first()
    if payment is None:
        return Response(
            {"success": False, "message": "Payment not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    serializer = RefundSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    amount = serializer.validated_data.get("amount") or payment.amount

    # BUG: BE-21 — no bounds check — `amount > payment.amount` is allowed
    # (over-refund) and already-refunded payments can be refunded again.
    payment.status = "refunded"
    payment.refundAmount = amount
    payment.refundId = f"refund_{secrets.token_hex(8)}"
    payment.save()

    return Response({"success": True, "data": {"payment": payment.to_dict()}})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def split(request):
    serializer = SplitPaymentSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    participants = data["participants"]
    if len(participants) < 1 or len(participants) > 3:
        return Response(
            {"success": False, "message": "Split requires 2-4 players total (1-3 friends)"},
            status=http_status.HTTP_400_BAD_REQUEST,
        )

    booking = Booking.objects(id=_oid(data["bookingId"])).first()
    if booking is None:
        return Response(
            {"success": False, "message": "Booking not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    split_count = len(participants) + 1
    per_person = math.ceil(booking.totalAmount / split_count)

    split_payment = SplitPayment(
        booking=booking.id,
        initiator=request.user.id,
        totalAmount=booking.totalAmount,
        splitCount=split_count,
        perPersonAmount=per_person,
        participants=[
            SplitParticipant(
                email=p["email"],
                user=_oid(p["userId"]) if p.get("userId") else None,
                status="pending",
            )
            for p in participants
        ],
        status="pending",
        expiresAt=datetime.utcnow() + timedelta(minutes=30),
    )
    split_payment.save()

    for p in participants:
        send_email(
            to=p["email"],
            subject="Split Payment Invite - CourtSync",
            body=f"You've been invited to split a booking. Your share: ₹{per_person}. Pay within 30 minutes.",
            type="split_payment_invite",
            metadata={"splitPaymentId": str(split_payment.id)},
        )

    return Response(
        {"success": True, "data": {"splitPayment": split_payment.to_dict()}},
        status=http_status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_split(request, split_id: str):
    split_payment = SplitPayment.objects(id=_oid(split_id)).first()
    if split_payment is None:
        return Response(
            {"success": False, "message": "Split payment not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )
    return Response({"success": True, "data": {"splitPayment": split_payment.to_dict()}})
