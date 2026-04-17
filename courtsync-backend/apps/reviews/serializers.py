from rest_framework import serializers


class ReviewCreateSerializer(serializers.Serializer):
    venueId = serializers.CharField()
    bookingId = serializers.CharField(required=False)
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(max_length=1000, required=False, allow_blank=True)


class FlagSerializer(serializers.Serializer):
    reason = serializers.CharField(required=False, allow_blank=True)


class ModerateSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=["hide", "approve"])
    note = serializers.CharField(required=False, allow_blank=True)
