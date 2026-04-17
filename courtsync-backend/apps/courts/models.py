"""Court MongoEngine document."""

from __future__ import annotations

from datetime import datetime

from mongoengine import (
    BooleanField,
    DateTimeField,
    Document,
    ObjectIdField,
    StringField,
)


class Court(Document):
    venue = ObjectIdField(required=True)
    name = StringField(required=True, max_length=100)
    type = StringField(choices=("singles", "doubles", "multi"), default="doubles")
    surface = StringField(
        choices=("wooden", "synthetic", "cement", "mat"),
        default="synthetic",
    )
    isActive = BooleanField(default=True)
    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    meta = {
        "collection": "courts",
        "indexes": [
            {"fields": ["venue", "name"], "unique": True},
        ],
    }

    def save(self, *args, **kwargs):
        self.updatedAt = datetime.utcnow()
        return super().save(*args, **kwargs)

    def to_dict(self) -> dict:
        return {
            "_id": str(self.id),
            "venue": str(self.venue),
            "name": self.name,
            "type": self.type,
            "surface": self.surface,
            "isActive": self.isActive,
        }
