"""Venue search.

Intentional bugs:
  * BE-22 — the Venue `location` field has no 2dsphere index (see
    `apps/venues/models.py`). Any attempt to use `lat`/`lng`/`radius`
    would fail. The parameters are simply ignored here, making geo
    search a no-op.
  * BE-24 — `GET /search/similar/:venueId` returns an empty stub
    regardless of the venue. A real implementation would score by
    city/price band/amenities overlap.
"""

from __future__ import annotations

from math import ceil

from rest_framework.decorators import api_view
from rest_framework.response import Response

from apps.venues.models import Venue


@api_view(["GET"])
def search_venues(request):
    q = request.query_params
    filter_: dict = {"isActive": True}

    text = q.get("q")
    if text:
        filter_["name"] = {"$regex": text, "$options": "i"}

    city = q.get("city")
    if city:
        filter_["address.city"] = {"$regex": city, "$options": "i"}

    # BUG: BE-22 — `lat`, `lng`, `radius` are accepted but ignored; no 2dsphere
    # index exists on Venue.location so `$near` can't be used either.

    min_price = q.get("minPrice")
    max_price = q.get("maxPrice")
    if min_price or max_price:
        bp: dict = {}
        if min_price:
            bp["$gte"] = float(min_price)
        if max_price:
            bp["$lte"] = float(max_price)
        filter_["basePrice"] = bp

    amenities = q.get("amenities")
    if amenities:
        filter_["amenities"] = {"$all": amenities.split(",")}

    sort = q.get("sort", "-avgRating")
    page = int(q.get("page", 1))
    limit = int(q.get("limit", 10))
    skip = (page - 1) * limit

    queryset = Venue.objects(__raw__=filter_).order_by(sort).skip(skip).limit(limit)
    total = Venue.objects(__raw__=filter_).count()

    return Response(
        {
            "success": True,
            "data": {
                "venues": [v.to_dict() for v in queryset],
                "pagination": {
                    "page": page,
                    "limit": limit,
                    "total": total,
                    "pages": ceil(total / limit) if limit else 0,
                },
            },
        }
    )


@api_view(["GET"])
def similar_venues(request, venue_id: str):
    # BUG: BE-24 — stubbed. Should score venues by city/price/amenity overlap.
    return Response({"success": True, "data": {"venues": []}})
