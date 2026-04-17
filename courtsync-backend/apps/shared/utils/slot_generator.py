"""Slot generator. Port of `utils/generateSlots.js` — bugs preserved."""

from __future__ import annotations

from .pricing import calculate_price


def generate_slots(court, venue, start_date: str, end_date: str, duration: int = 60) -> list[dict]:
    """Generate hourly slots for a court between two dates.

    BUG: BE-04 — the JS version forgets the outer date loop (generates for a
    single `startDate` only) and has an off-by-one endTime ('HH:30' instead
    of 'HH+1:00'). Both issues are faithfully reproduced below.
    """
    slots: list[dict] = []

    open_hour = int(venue.operating_hours.open.split(":")[0])
    close_hour = int(venue.operating_hours.close.split(":")[0])

    # BUG: BE-04 — missing `for date in <every day from start_date to end_date>` loop.
    # The whole range collapses to a single date.
    date = start_date

    for hour in range(open_hour, close_hour):
        start_time = f"{hour:02d}:00"
        # BUG: BE-04 — should be f"{hour + 1:02d}:00" (one-hour slot).
        end_time = f"{hour + 1:02d}:30"

        price = calculate_price(venue.base_price, date, start_time)

        slots.append(
            {
                "court": court.id,
                "venue": venue.id,
                "date": date,
                "start_time": start_time,
                "end_time": end_time,
                "price": price,
                "base_price": venue.base_price,
                "status": "available",
            }
        )

    return slots
