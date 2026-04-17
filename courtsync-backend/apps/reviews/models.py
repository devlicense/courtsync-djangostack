"""Review MongoEngine document."""

from __future__ import annotations

from datetime import datetime

from mongoengine import (
    BooleanField,
    DateTimeField,
    Document,
    IntField,
    ObjectIdField,
    StringField,
)


class Review(Document):
    user = ObjectIdField(required=True)
    venue = ObjectIdField(required=True)
    booking = ObjectIdField()
    rating = IntField(required=True, min_value=1, max_value=5)
    comment = StringField(max_length=1000)
    isVisible = BooleanField(default=True)
    isFlagged = BooleanField(default=False)
    flaggedBy = ObjectIdField()
    flagReason = StringField(default="")
    moderatedBy = ObjectIdField()
    moderationNote = StringField(default="")

    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    meta = {
        "collection": "reviews",
        "indexes": [
            {"fields": ["venue", "-createdAt"]},
            {"fields": ["user", "venue"]},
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
            "booking": str(self.booking) if self.booking else None,
            "rating": self.rating,
            "comment": self.comment,
            "isVisible": self.isVisible,
            "isFlagged": self.isFlagged,
            "flaggedBy": str(self.flaggedBy) if self.flaggedBy else None,
            "flagReason": self.flagReason,
            "moderatedBy": str(self.moderatedBy) if self.moderatedBy else None,
            "moderationNote": self.moderationNote,
            "createdAt": self.createdAt.isoformat() if self.createdAt else None,
        }
