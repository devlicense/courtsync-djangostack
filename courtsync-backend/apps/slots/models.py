"""Slot MongoEngine document.

BUG: BE-11 — no unique index on (court, date, startTime), so the seeder /
generator can happily insert duplicates.
"""

from __future__ import annotations

from datetime import datetime

from mongoengine import (
    DateTimeField,
    Document,
    FloatField,
    ObjectIdField,
    StringField,
)


class Slot(Document):
    court = ObjectIdField(required=True)
    venue = ObjectIdField(required=True)
    date = StringField(required=True)  # 'YYYY-MM-DD'
    startTime = StringField(required=True)
    endTime = StringField(required=True)
    price = FloatField(required=True)
    basePrice = FloatField(required=True)
    status = StringField(
        choices=("available", "locked", "booked", "maintenance"),
        default="available",
    )
    lockedBy = ObjectIdField()
    lockedAt = DateTimeField()
    lockExpiresAt = DateTimeField()
    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    meta = {
        "collection": "slots",
        "indexes": [
            {"fields": ["court", "date", "startTime"]},
            {"fields": ["venue", "date"]},
            {"fields": ["status"]},
            # BUG: BE-11 — missing `unique: True` on the (court, date, startTime)
            # compound. Without it, the generator can create duplicate slots.
        ],
    }

    def save(self, *args, **kwargs):
        self.updatedAt = datetime.utcnow()
        return super().save(*args, **kwargs)

    def to_dict(self) -> dict:
        return {
            "_id": str(self.id),
            "court": str(self.court),
            "venue": str(self.venue),
            "date": self.date,
            "startTime": self.startTime,
            "endTime": self.endTime,
            "price": self.price,
            "basePrice": self.basePrice,
            "status": self.status,
            "lockedBy": str(self.lockedBy) if self.lockedBy else None,
            "lockedAt": self.lockedAt.isoformat() if self.lockedAt else None,
            "lockExpiresAt": self.lockExpiresAt.isoformat() if self.lockExpiresAt else None,
        }
