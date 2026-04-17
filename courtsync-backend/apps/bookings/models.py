"""Booking MongoEngine document.

BUG: BE-10 — no compound unique index on (slot, status != 'cancelled') which
would prevent double bookings at the storage layer.
"""

from __future__ import annotations

from datetime import datetime

from mongoengine import (
    BooleanField,
    DateTimeField,
    Document,
    FloatField,
    IntField,
    ListField,
    ObjectIdField,
    StringField,
)


class Booking(Document):
    user = ObjectIdField(required=True)
    venue = ObjectIdField(required=True)
    court = ObjectIdField(required=True)
    slot = ObjectIdField(required=True)
    status = StringField(
        choices=("pending", "locked", "confirmed", "completed", "cancelled"),
        default="pending",
    )
    totalAmount = FloatField(required=True)
    paymentStatus = StringField(
        choices=("pending", "paid", "refunded", "partially_refunded", "failed"),
        default="pending",
    )
    bookingDate = StringField(required=True)
    startTime = StringField(required=True)
    endTime = StringField(required=True)
    isRecurring = BooleanField(default=False)
    recurringWeeks = IntField(default=0)
    recurringDay = IntField()
    parentBooking = ObjectIdField()
    cancellationReason = StringField(default="")
    refundAmount = FloatField(default=0)
    refundPercentage = FloatField(default=0)
    players = ListField(ObjectIdField(), default=list)
    notes = StringField(default="")

    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    meta = {
        "collection": "bookings",
        "indexes": [
            {"fields": ["user", "status"]},
            {"fields": ["venue", "bookingDate"]},
            # BUG: BE-10 — no compound unique index on slot with a filter
            # excluding cancelled bookings. Without this, two users can both
            # successfully POST /api/bookings for the same slot id.
        ],
    }

    def save(self, *args, **kwargs):
        self.updatedAt = datetime.utcnow()
        return super().save(*args, **kwargs)

    def to_dict(self) -> dict:
        return {
            "_id": str(self.id),
            "user": str(self.user),
            "venue": str(self.venue),
            "court": str(self.court),
            "slot": str(self.slot),
            "status": self.status,
            "totalAmount": self.totalAmount,
            "paymentStatus": self.paymentStatus,
            "bookingDate": self.bookingDate,
            "startTime": self.startTime,
            "endTime": self.endTime,
            "isRecurring": self.isRecurring,
            "recurringWeeks": self.recurringWeeks,
            "recurringDay": self.recurringDay,
            "parentBooking": str(self.parentBooking) if self.parentBooking else None,
            "cancellationReason": self.cancellationReason,
            "refundAmount": self.refundAmount,
            "refundPercentage": self.refundPercentage,
            "players": [str(p) for p in self.players],
            "notes": self.notes,
            "createdAt": self.createdAt.isoformat() if self.createdAt else None,
        }
