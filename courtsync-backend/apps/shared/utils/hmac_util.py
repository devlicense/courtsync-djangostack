"""HMAC-SHA256 helpers for the mock payment gateway."""

from __future__ import annotations

import hashlib
import hmac

from django.conf import settings


def generate_signature(order_id: str, payment_id: str) -> str:
    body = f"{order_id}|{payment_id}".encode()
    return hmac.new(
        settings.PAYMENT_SECRET.encode(),
        body,
        hashlib.sha256,
    ).hexdigest()


def verify_signature(order_id: str, payment_id: str, signature: str) -> bool:
    expected = generate_signature(order_id, payment_id)
    return hmac.compare_digest(expected, signature)
