from rest_framework import serializers


class GenerateSlotsSerializer(serializers.Serializer):
    courtId = serializers.CharField()
    startDate = serializers.CharField()
    endDate = serializers.CharField()
    duration = serializers.IntegerField(required=False, default=60)
