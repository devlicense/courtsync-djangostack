"""Notification views."""

from __future__ import annotations

from bson import ObjectId
from bson.errors import InvalidId
from rest_framework import status as http_status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Notification


def _oid(s: str) -> ObjectId:
    try:
        return ObjectId(s)
    except InvalidId:
        raise NotFound("Not found")


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_notifications(request):
    q = request.query_params
    page = int(q.get("page", 1))
    limit = int(q.get("limit", 20))
    unread_only = q.get("unreadOnly") == "true"

    filter_: dict = {"user": request.user.id}
    if unread_only:
        filter_["isRead"] = False

    queryset = (
        Notification.objects(**filter_)
        .order_by("-createdAt")
        .skip((page - 1) * limit)
        .limit(limit)
    )
    total = Notification.objects(**filter_).count()
    unread_count = Notification.objects(user=request.user.id, isRead=False).count()

    return Response(
        {
            "success": True,
            "data": {
                "notifications": [n.to_dict() for n in queryset],
                "unreadCount": unread_count,
                "pagination": {"page": page, "limit": limit, "total": total},
            },
        }
    )


@api_view(["PUT"])
@permission_classes([IsAuthenticated])
def mark_read(request, notif_id: str):
    notif = Notification.objects(id=_oid(notif_id), user=request.user.id).first()
    if notif is None:
        return Response(
            {"success": False, "message": "Notification not found"},
            status=http_status.HTTP_404_NOT_FOUND,
        )
    notif.isRead = True
    notif.save()
    return Response({"success": True, "data": {"notification": notif.to_dict()}})


@api_view(["PUT"])
@permission_classes([IsAuthenticated])
def mark_all_read(request):
    Notification.objects(user=request.user.id, isRead=False).update(set__isRead=True)
    return Response({"success": True, "message": "All notifications marked as read"})
