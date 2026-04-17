from rest_framework import serializers


class BookingCreateSerializer(serializers.Serializer):
    slotId = serializers.CharField()
    venueId = serializers.CharField(required=False)
    courtId = serializers.CharField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True)


class BookingCancelSerializer(serializers.Serializer):
    reason = serializers.CharField(required=False, allow_blank=True)


class RecurringBookingSerializer(serializers.Serializer):
    slotId = serializers.CharField()
    weeks = serializers.IntegerField(min_value=1, max_value=52)
    dayOfWeek = serializers.IntegerField(min_value=0, max_value=6, required=False)
