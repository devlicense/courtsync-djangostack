"""MongoEngine User document.

Mirrors `models/User.js` from the MERN backend.

BUG: BE-01 — `email` has NO unique index, so the same address can register any
number of times. Passwords are also stored as plaintext (see `views.py` where
`make_password` is imported but never called). These are two halves of the
same ticket.
"""

from __future__ import annotations

from datetime import datetime

from mongoengine import (
    BooleanField,
    DateTimeField,
    Document,
    EmbeddedDocument,
    EmbeddedDocumentField,
    StringField,
)


class UserPreferences(EmbeddedDocument):
    notifications = BooleanField(default=True)
    emailUpdates = BooleanField(default=True)


class User(Document):
    name = StringField(required=True, max_length=100)
    # BUG: BE-01 — no `unique=True` on email, same address can register twice.
    email = StringField(required=True)
    password = StringField(required=True, min_length=6)
    phone = StringField(default="")
    role = StringField(choices=("player", "owner", "admin"), default="player")
    avatar = StringField(default="")
    isVerified = BooleanField(default=False)
    onboardingComplete = BooleanField(default=False)
    resetPasswordToken = StringField()
    resetPasswordExpiry = DateTimeField()
    refreshToken = StringField()
    preferences = EmbeddedDocumentField(UserPreferences, default=UserPreferences)

    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    meta = {
        "collection": "users",
        "indexes": [
            {"fields": ["$name", "$email"], "name": "user_text"},
            # BUG: BE-01 — intentionally NO unique index on email.
        ],
    }

    # DRF auth plumbing ------------------------------------------------------
    # These two attributes let DRF permission classes treat a MongoEngine
    # Document like a Django user without us inheriting from AbstractBaseUser.
    is_authenticated = False
    is_anonymous = False

    def save(self, *args, **kwargs):
        self.updatedAt = datetime.utcnow()
        return super().save(*args, **kwargs)

    def to_public_dict(self) -> dict:
        return {
            "_id": str(self.id),
            "name": self.name,
            "email": self.email,
            "phone": self.phone,
            "role": self.role,
            "avatar": self.avatar,
            "isVerified": self.isVerified,
            "onboardingComplete": self.onboardingComplete,
        }
