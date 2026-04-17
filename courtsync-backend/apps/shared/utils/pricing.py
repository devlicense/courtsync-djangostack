"""Dynamic pricing + refund helpers. Port of `utils/pricing.js`."""

from __future__ import annotations

from datetime import datetime


def calculate_price(base_price: float, date: str, start_time: str) -> float:
    """Return the final slot price for a given base, date, and start time.

    Intended rules:
      * Peak hours (17:00–21:00 on weekdays): 1.5x
      * Weekends (Sat/Sun): 1.5x
      * Peak + weekend: 2x
      * Holidays: holiday.multiplier (2.0–2.5)

    BUG: BE-18 — this implementation just returns `base_price` and ignores
    every rule above. Holidays collection is never consulted. Fixing this
    means importing the Holiday model, parsing `date`/`start_time`, and
    applying the right multiplier.
    """
    # BUG: BE-18 — pricing never actually multiplies anything.
    return base_price


def calculate_refund(total_amount: float, booking_date: str, start_time: str) -> dict:
    """Refund policy: >24h out = 100%, 12-24h = 50%, <12h = 0%."""
    booking_dt = datetime.fromisoformat(f"{booking_date}T{start_time}")
    hours_until = (booking_dt - datetime.utcnow()).total_seconds() / 3600

    if hours_until > 24:
        return {"refund_amount": total_amount, "refund_percentage": 100}
    if hours_until > 12:
        return {"refund_amount": total_amount * 0.5, "refund_percentage": 50}
    return {"refund_amount": 0, "refund_percentage": 0}
