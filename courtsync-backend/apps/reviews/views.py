"""Review views.

Intentional bugs:
  * BE-16 — `POST /reviews` lets a user review a venue without checking
    whether they have a completed booking there. Fix: verify
    `Booking.objects(user=..., venue=..., status='completed').count() > 0`.
  * BE-23 — `PUT /reviews/:id/moderate` has only `IsAuthenticated`, not
    `IsAdmin`. Any signed-in user can moderate reviews.
"""

from __future__ import annotations

import re

from bson import ObjectId
from bson.errors import InvalidId
from rest_framework import status as http_status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.shared.permissions import IsAdmin  # noqa: F401 — BE-23 tell

from .models import Review
from .serializers import (
    FlagSerializer,
    ModerateSerializer,
    ReviewCreateSerializer,
)


def _oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except InvalidId:
        raise NotFound("Not found")


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_review(request):
    serializer = ReviewCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    # BUG: BE-16 — no check that the user has a completed booking at this
    # venue. Anyone can review anywhere, even without ever booking.
    review = Review(
        user=request.user.id,
        venue=_oid(data["venueId"]),
        booking=_oid(data["bookingId"]) if data.get("bookingId") else None,
        rating=data["rating"],
        comment=data.get("comment", ""),
    )
    review.save()
    return Response(
        {"success": True, "data": {"review": review.to_dict()}},
        status=http_status.HTTP_201_CREATED,
    )


@api_view(["GET"])
def reviews_by_venue(request, venue_id: str):
    q = request.query_params
    page = int(q.get("page", 1))
    limit = int(q.get("limit", 10))
    sort = q.get("sort", "-createdAt")
    vid = _oid(venue_id)

    reviews = list(
        Review.objects(venue=vid)
        .order_by(sort)
        .skip((page - 1) * limit)
        .limit(limit)
    )
    all_reviews = list(Review.objects(venue=vid))
    total = len(all_reviews)
    avg = sum(r.rating for r in all_reviews) / total if total else 0

    return Response(
        {
            "success": True,
            "data": {
                "reviews": [r.to_dict() for r in reviews],
                "avgRating": round(avg * 10) / 10,
                "total": total,
                "pagination": {"page": page, "limit": limit, "total": total},
            },
        }
    )


@api_view(["GET"])
def search_reviews(request):
    q = request.query_params.get("q", "")
    if not q:
        return Response({"success": True, "data": {"reviews": []}})
    # Same unsafe regex pattern as the JS version (consistent with BE-08 vibe).
    reviews = list(
        Review.objects(comment=re.compile(q, re.IGNORECASE)).limit(20)
    )
    return Response({"success": True, "data": {"reviews": [r.to_dict() for r in reviews]}})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def flag_review(request, review_id: str):
    review = Review.objects(id=_oid(review_id)).first()
    if review is None:
        return Response(
            {"success": False, "message": "Review not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )
    serializer = FlagSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    review.isFlagged = True
    review.flaggedBy = request.user.id
    review.flagReason = serializer.validated_data.get("reason", "")
    review.save()
    return Response({"success": True, "data": {"review": review.to_dict()}})


@api_view(["PUT"])
# BUG: BE-23 — should be `[IsAuthenticated, IsAdmin]`. Any logged-in user
# can moderate reviews right now.
@permission_classes([IsAuthenticated])
def moderate_review(request, review_id: str):
    review = Review.objects(id=_oid(review_id)).first()
    if review is None:
        return Response(
            {"success": False, "message": "Review not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )
    serializer = ModerateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    if data["action"] == "hide":
        review.isVisible = False
    else:
        review.isFlagged = False
        review.isVisible = True

    review.moderatedBy = request.user.id
    review.moderationNote = data.get("note", "")
    review.save()
    return Response({"success": True, "data": {"review": review.to_dict()}})
