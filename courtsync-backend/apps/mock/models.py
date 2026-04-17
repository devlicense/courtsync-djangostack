"""MockEmail + Holiday MongoEngine documents — shared mock infra."""

from __future__ import annotations

from datetime import datetime

from mongoengine import (
    BooleanField,
    DateTimeField,
    DictField,
    Document,
    FloatField,
    StringField,
)


EMAIL_TYPES = (
    "welcome",
    "booking_confirmation",
    "booking_cancellation",
    "password_reset",
    "payment_receipt",
    "split_payment_invite",
    "reminder",
)


class MockEmail(Document):
    to = StringField(required=True)
    # BUG: BE-25 — no indexes on sender/recipient/type make the
    # /api/mock/emails inbox slow at any real volume. The MERN version
    # also lacks these. Fix: add indexes on (`to`, `-createdAt`) and `type`.
    from_addr = StringField(default="noreply@courtsync.com", db_field="from")
    subject = StringField(required=True)
    body = StringField(required=True)
    type = StringField(required=True, choices=EMAIL_TYPES)
    metadata = DictField(default=dict)

    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    meta = {
        "collection": "mock_emails",
        "indexes": [
            # BUG: BE-25 — no index on (`to`, `-createdAt`) or `type`. The
            # mock inbox does range queries on those every page load.
        ],
    }

    def save(self, *args, **kwargs):
        self.updatedAt = datetime.utcnow()
        return super().save(*args, **kwargs)

    def to_dict(self) -> dict:
        return {
            "_id": str(self.id),
            "to": self.to,
            "from": self.from_addr,
            "subject": self.subject,
            "body": self.body,
            "type": self.type,
            "metadata": dict(self.metadata),
            "createdAt": self.createdAt.isoformat() if self.createdAt else None,
        }


class Holiday(Document):
    name = StringField(required=True)
    date = StringField(required=True, unique=True)
    multiplier = FloatField(default=2.5)
    isActive = BooleanField(default=True)

    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    meta = {
        "collection": "holidays",
        "indexes": [{"fields": ["date"]}],
    }

    def save(self, *args, **kwargs):
        self.updatedAt = datetime.utcnow()
        return super().save(*args, **kwargs)
