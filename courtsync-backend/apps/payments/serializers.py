from rest_framework import serializers


class CreateOrderSerializer(serializers.Serializer):
    bookingId = serializers.CharField()
    method = serializers.ChoiceField(
        choices=["card", "upi", "wallet", "net_banking"], required=False
    )


class VerifyPaymentSerializer(serializers.Serializer):
    gateway_order_id = serializers.CharField()
    gateway_payment_id = serializers.CharField()
    gateway_signature = serializers.CharField()


class WebhookSerializer(serializers.Serializer):
    order_id = serializers.CharField()
    payment_id = serializers.CharField()
    status = serializers.CharField()


class RefundSerializer(serializers.Serializer):
    amount = serializers.FloatField(required=False, min_value=0)


class SplitParticipantSerializer(serializers.Serializer):
    email = serializers.EmailField()
    userId = serializers.CharField(required=False, allow_null=True)


class SplitPaymentSerializer(serializers.Serializer):
    bookingId = serializers.CharField()
    participants = serializers.ListField(child=SplitParticipantSerializer())
