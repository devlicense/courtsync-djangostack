"""Mock gateway + mock email inbox."""

from __future__ import annotations

import secrets
import time

from rest_framework.decorators import api_view
from rest_framework.response import Response

from apps.shared.utils import generate_signature

from .models import MockEmail


@api_view(["GET"])
def mock_payment(request):
    q = request.query_params
    return Response(
        {
            "success": True,
            "data": {
                "orderId": q.get("orderId", ""),
                "amount": float(q.get("amount", 0) or 0),
                "currency": q.get("currency", "INR"),
                "methods": ["card", "upi", "wallet", "net_banking"],
                "testCards": {
                    "success": "4111111111111111",
                    "failure": "4000000000000002",
                },
            },
        }
    )


@api_view(["POST"])
def process_payment(request):
    order_id = request.data.get("orderId")
    method = request.data.get("method")
    card_number = request.data.get("cardNumber")

    is_success = card_number != "4000000000000002"
    payment_id = f"pay_{secrets.token_hex(16)}"

    signature = generate_signature(order_id, payment_id) if is_success else ""

    # Simulate slight delay.
    time.sleep(0.1)

    return Response(
        {
            "success": is_success,
            "data": {
                "orderId": order_id,
                "paymentId": payment_id,
                "status": "success" if is_success else "failed",
                "signature": signature,
                "method": method,
            },
        }
    )


@api_view(["GET"])
def list_emails(request):
    q = request.query_params
    page = int(q.get("page", 1))
    limit = int(q.get("limit", 20))

    filter_: dict = {}
    if q.get("to"):
        filter_["to"] = q["to"]
    if q.get("type"):
        filter_["type"] = q["type"]

    emails = list(
        MockEmail.objects(**filter_)
        .order_by("-createdAt")
        .skip((page - 1) * limit)
        .limit(limit)
    )
    total = MockEmail.objects(**filter_).count()

    return Response(
        {
            "success": True,
            "data": {
                "emails": [e.to_dict() for e in emails],
                "pagination": {"page": page, "limit": limit, "total": total},
            },
        }
    )
