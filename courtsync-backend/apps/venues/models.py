"""Venue MongoEngine document. Port of `models/Venue.js`."""

from __future__ import annotations

from datetime import datetime

from mongoengine import (
    BooleanField,
    DateTimeField,
    Document,
    EmbeddedDocument,
    EmbeddedDocumentField,
    FloatField,
    IntField,
    ListField,
    ObjectIdField,
    PointField,
    StringField,
)


AMENITIES = (
    "parking", "washroom", "cafeteria", "wifi", "water", "first_aid",
    "coaching", "equipment_rental", "changing_room", "locker",
    "lighting", "air_conditioning",
)


class Address(EmbeddedDocument):
    street = StringField(required=True)
    city = StringField(required=True)
    state = StringField(required=True)
    zipCode = StringField(required=True)


class OperatingHours(EmbeddedDocument):
    open = StringField(default="06:00")
    close = StringField(default="22:00")


class Venue(Document):
    name = StringField(required=True, max_length=200)
    description = StringField(max_length=2000, default="")
    owner = ObjectIdField(required=True)
    address = EmbeddedDocumentField(Address, required=True)
    # GeoJSON Point — [longitude, latitude]. BUG: BE-22 — no 2dsphere index below.
    location = PointField(default=lambda: {"type": "Point", "coordinates": [0.0, 0.0]})
    phone = StringField(default="")
    email = StringField(default="")
    photos = ListField(StringField(), default=list)
    amenities = ListField(StringField(choices=AMENITIES), default=list)
    operatingHours = EmbeddedDocumentField(OperatingHours, default=OperatingHours)
    basePrice = FloatField(required=True, min_value=0)
    isActive = BooleanField(default=True)
    isUnderMaintenance = BooleanField(default=False)
    avgRating = FloatField(default=0, min_value=0, max_value=5)
    totalReviews = IntField(default=0)
    totalBookings = IntField(default=0)
    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    # Python-side alias so snake_case imports in utils keep working.
    @property
    def operating_hours(self) -> OperatingHours:
        return self.operatingHours

    @property
    def base_price(self) -> float:
        return self.basePrice

    meta = {
        "collection": "venues",
        "indexes": [
            {"fields": ["$name", "$description"], "name": "venue_text"},
            # BUG: BE-22 — no geospatial 2dsphere index on `location`. Any
            # $near query will fail until this is added:
            # {"fields": [("location", "2dsphere")]}
        ],
    }

    def save(self, *args, **kwargs):
        self.updatedAt = datetime.utcnow()
        return super().save(*args, **kwargs)

    def to_dict(self) -> dict:
        return {
            "_id": str(self.id),
            "name": self.name,
            "description": self.description,
            "owner": str(self.owner),
            "address": {
                "street": self.address.street,
                "city": self.address.city,
                "state": self.address.state,
                "zipCode": self.address.zipCode,
            } if self.address else {},
            "location": self.location,
            "phone": self.phone,
            "email": self.email,
            "photos": list(self.photos),
            "amenities": list(self.amenities),
            "operatingHours": {
                "open": self.operatingHours.open,
                "close": self.operatingHours.close,
            },
            "basePrice": self.basePrice,
            "isActive": self.isActive,
            "isUnderMaintenance": self.isUnderMaintenance,
            "avgRating": self.avgRating,
            "totalReviews": self.totalReviews,
            "totalBookings": self.totalBookings,
            "createdAt": self.createdAt.isoformat() if self.createdAt else None,
        }
