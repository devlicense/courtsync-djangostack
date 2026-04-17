"""DRF serializers for the venues app."""

from __future__ import annotations

from rest_framework import serializers


class AddressSerializer(serializers.Serializer):
    street = serializers.CharField()
    city = serializers.CharField()
    state = serializers.CharField()
    zipCode = serializers.CharField()


class OperatingHoursSerializer(serializers.Serializer):
    open = serializers.CharField(default="06:00")
    close = serializers.CharField(default="22:00")


class VenueCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True, max_length=2000)
    address = AddressSerializer()
    phone = serializers.CharField(required=False, allow_blank=True)
    email = serializers.CharField(required=False, allow_blank=True)
    photos = serializers.ListField(child=serializers.CharField(), required=False)
    amenities = serializers.ListField(child=serializers.CharField(), required=False)
    operatingHours = OperatingHoursSerializer(required=False)
    basePrice = serializers.FloatField(min_value=0)


class VenueUpdateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=200, required=False)
    description = serializers.CharField(required=False, allow_blank=True, max_length=2000)
    address = AddressSerializer(required=False)
    phone = serializers.CharField(required=False, allow_blank=True)
    email = serializers.CharField(required=False, allow_blank=True)
    photos = serializers.ListField(child=serializers.CharField(), required=False)
    amenities = serializers.ListField(child=serializers.CharField(), required=False)
    operatingHours = OperatingHoursSerializer(required=False)
    basePrice = serializers.FloatField(min_value=0, required=False)
    isActive = serializers.BooleanField(required=False)
    isUnderMaintenance = serializers.BooleanField(required=False)
