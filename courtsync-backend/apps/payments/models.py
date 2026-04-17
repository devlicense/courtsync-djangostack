"""Payment + SplitPayment MongoEngine documents."""

from __future__ import annotations

from datetime import datetime

from mongoengine import (
    DateTimeField,
    DictField,
    Document,
    EmbeddedDocument,
    EmbeddedDocumentListField,
    FloatField,
    IntField,
    ObjectIdField,
    StringField,
)


class Payment(Document):
    booking = ObjectIdField(required=True)
    user = ObjectIdField(required=True)
    amount = FloatField(required=True)
    currency = StringField(default="INR")
    status = StringField(
        choices=("pending", "completed", "failed", "refunded"),
        default="pending",
    )
    method = StringField(
        choices=("card", "upi", "wallet", "net_banking"),
        default="card",
    )
    gatewayOrderId = StringField(default="")
    gatewayPaymentId = StringField(default="")
    gatewaySignature = StringField(default="")
    refundId = StringField(default="")
    refundAmount = FloatField(default=0)
    metadata = DictField(default=dict)

    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    meta = {
        "collection": "payments",
        "indexes": [
            {"fields": ["booking"]},
            {"fields": ["user"]},
            {"fields": ["gatewayOrderId"]},
        ],
    }

    def save(self, *args, **kwargs):
        self.updatedAt = datetime.utcnow()
        return super().save(*args, **kwargs)

    def to_dict(self) -> dict:
        return {
            "_id": str(self.id),
            "booking": str(self.booking),
            "user": str(self.user),
            "amount": self.amount,
            "currency": self.currency,
            "status": self.status,
            "method": self.method,
            "gatewayOrderId": self.gatewayOrderId,
            "gatewayPaymentId": self.gatewayPaymentId,
            "gatewaySignature": self.gatewaySignature,
            "refundId": self.refundId,
            "refundAmount": self.refundAmount,
            "createdAt": self.createdAt.isoformat() if self.createdAt else None,
        }


class SplitParticipant(EmbeddedDocument):
    user = ObjectIdField()
    email = StringField()
    status = StringField(
        choices=("pending", "paid", "declined", "expired"),
        default="pending",
    )
    paidAt = DateTimeField()
    paymentId = ObjectIdField()


class SplitPayment(Document):
    booking = ObjectIdField(required=True)
    initiator = ObjectIdField(required=True)
    totalAmount = FloatField(required=True)
    splitCount = IntField(required=True, min_value=2, max_value=4)
    perPersonAmount = FloatField(required=True)
    participants = EmbeddedDocumentListField(SplitParticipant, default=list)
    status = StringField(
        choices=("pending", "partially_paid", "completed", "expired", "cancelled"),
        default="pending",
    )
    expiresAt = DateTimeField(required=True)

    createdAt = DateTimeField(default=datetime.utcnow)
    updatedAt = DateTimeField(default=datetime.utcnow)

    meta = {
        "collection": "split_payments",
        "indexes": [
            {"fields": ["booking"]},
            {"fields": ["initiator"]},
        ],
    }

    def save(self, *args, **kwargs):
        self.updatedAt = datetime.utcnow()
        return super().save(*args, **kwargs)

    def to_dict(self) -> dict:
        return {
            "_id": str(self.id),
            "booking": str(self.booking),
            "initiator": str(self.initiator),
            "totalAmount": self.totalAmount,
            "splitCount": self.splitCount,
            "perPersonAmount": self.perPersonAmount,
            "participants": [
                {
                    "user": str(p.user) if p.user else None,
                    "email": p.email,
                    "status": p.status,
                    "paidAt": p.paidAt.isoformat() if p.paidAt else None,
                    "paymentId": str(p.paymentId) if p.paymentId else None,
                }
                for p in self.participants
            ],
            "status": self.status,
            "expiresAt": self.expiresAt.isoformat() if self.expiresAt else None,
        }
