"""Owner-signup onboarding flow."""

from __future__ import annotations

from bson import ObjectId
from bson.errors import InvalidId
from rest_framework import status as http_status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.courts.models import Court
from apps.venues.models import Address, OperatingHours, Venue
from apps.venues.serializers import VenueCreateSerializer


def _oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except InvalidId:
        raise NotFound("Not found")


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_venue(request):
    serializer = VenueCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    addr = data.pop("address")
    hours = data.pop("operatingHours", None)

    venue = Venue(
        owner=request.user.id,
        address=Address(**addr),
        operatingHours=OperatingHours(**hours) if hours else OperatingHours(),
        **data,
    )
    venue.save()
    return Response(
        {"success": True, "data": {"venue": venue.to_dict()}},
        status=http_status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def add_courts(request):
    venue_id = request.data.get("venueId")
    courts_data = request.data.get("courts", [])

    venue = Venue.objects(id=_oid(venue_id)).first()
    if venue is None:
        return Response(
            {"success": False, "message": "Venue not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )

    created: list[Court] = []
    for c in courts_data:
        court = Court(venue=venue.id, **c)
        court.save()
        created.append(court)

    return Response(
        {"success": True, "data": {"courts": [c.to_dict() for c in created]}},
        status=http_status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def complete(request):
    user = request.user
    user.onboardingComplete = True
    user.role = "owner"
    user.save()
    return Response({"success": True, "data": {"user": user.to_public_dict()}})
