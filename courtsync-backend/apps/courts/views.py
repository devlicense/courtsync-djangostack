"""Court CRUD. These DO use the `IsOwner` role check — contrast with venues."""

from __future__ import annotations

from bson import ObjectId
from bson.errors import InvalidId
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.shared.permissions import IsOwner

from .models import Court
from .serializers import CourtCreateSerializer, CourtUpdateSerializer


def _oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except InvalidId:
        raise NotFound("Not found")


@api_view(["POST"])
@permission_classes([IsAuthenticated, IsOwner])
def create_court(request):
    serializer = CourtCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    court = Court(**serializer.validated_data)
    court.save()
    return Response(
        {"success": True, "data": {"court": court.to_dict()}},
        status=status.HTTP_201_CREATED,
    )


@api_view(["PUT", "DELETE"])
@permission_classes([IsAuthenticated, IsOwner])
def court_detail(request, court_id: str):
    court = Court.objects(id=_oid(court_id)).first()
    if court is None:
        return Response(
            {"success": False, "message": "Court not found"},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "DELETE":
        court.isActive = False
        court.save()
        return Response({"success": True, "message": "Court deactivated"})

    serializer = CourtUpdateSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    for field, value in serializer.validated_data.items():
        setattr(court, field, value)
    court.save()
    return Response({"success": True, "data": {"court": court.to_dict()}})
