"""Wallet views.

BUG: BE-20 — wallet is a façade. There's no persisted balance or transaction
history — the GET always returns `{balance: 0, transactions: []}` and the
top-up endpoint pretends to succeed but doesn't persist anything. A real
implementation needs a Wallet model (or a `balance` field on User) plus a
WalletTransaction model with at least type / amount / description / createdAt.
"""

from __future__ import annotations

from datetime import datetime

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_wallet(request):
    # BUG: BE-20 — hardcoded empty wallet, no transactions collection.
    return Response({"success": True, "data": {"balance": 0, "transactions": []}})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def topup(request):
    amount = request.data.get("amount")
    try:
        amount = float(amount)
    except (TypeError, ValueError):
        amount = 0
    if not amount or amount <= 0:
        return Response(
            {"success": False, "message": "Invalid amount"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # BUG: BE-20 — nothing is persisted; next GET will still be 0.
    return Response(
        {
            "success": True,
            "data": {
                "balance": amount,
                "transaction": {
                    "type": "credit",
                    "amount": amount,
                    "description": "Wallet top-up",
                    "createdAt": datetime.utcnow().isoformat(),
                },
            },
        }
    )
