"""Notification MongoEngine document."""

from __future__ import annotations

from datetime import datetime

from mongoengine import (
    BooleanField,
    DateTimeField,
    DictField,
    Document,
    ObjectIdField,
    StringField,
)


NOTIF_TYPES = (
    "booking_confirmed",
    "booking_cancelled",
    "payment_success",
    "payment_failed",
    "review_response",
    "slot_available",
    "split_payment_request",
    "split_payment_update",
    "reminder",
    "system",
)


class Notification(Document):
    user = ObjectIdField(required=True)
    type = StringField(required=True, choices=NOTIF_TYPES)
    title = StringField(required=True)
    message = StringField(required=True)
    isRead = BooleanField(default=False)
    metadata = DictField(default=dict)

    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    meta = {
        "collection": "notifications",
        "indexes": [
            {"fields": ["user", "isRead", "-createdAt"]},
        ],
    }

    def save(self, *args, **kwargs):
        self.updatedAt = datetime.utcnow()
        return super().save(*args, **kwargs)

    def to_dict(self) -> dict:
        return {
            "_id": str(self.id),
            "user": str(self.user),
            "type": self.type,
            "title": self.title,
            "message": self.message,
            "isRead": self.isRead,
            "metadata": dict(self.metadata),
            "createdAt": self.createdAt.isoformat() if self.createdAt else None,
        }
