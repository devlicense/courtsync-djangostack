"""Custom DRF permissions for role- and ownership-based auth.

The MERN version exposes `authenticate` (login required) and `authorize(*roles)`
(role check). We translate those to `IsAuthenticated` + three role-specific
permission classes. `IsOwnerOfVenue` is a lightweight object-level permission
that compares `obj.owner` to the request user.
"""

from __future__ import annotations

from rest_framework.permissions import BasePermission, IsAuthenticated  # noqa: F401


class IsAdmin(BasePermission):
    """Authenticated AND `role == 'admin'`."""

    def has_permission(self, request, view):
        user = request.user
        return bool(user and getattr(user, "is_authenticated", False) and user.role == "admin")


class IsOwner(BasePermission):
    """Authenticated AND `role in {'owner', 'admin'}` — maps to MERN `authorize('owner','admin')`."""

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and getattr(user, "is_authenticated", False)
            and user.role in ("owner", "admin")
        )


class IsPlayer(BasePermission):
    """Authenticated AND `role == 'player'`."""

    def has_permission(self, request, view):
        user = request.user
        return bool(user and getattr(user, "is_authenticated", False) and user.role == "player")


class IsOwnerOfVenue(BasePermission):
    """Object-level: the venue's `owner` must match the request user (admins bypass)."""

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not getattr(user, "is_authenticated", False):
            return False
        if user.role == "admin":
            return True
        owner_id = getattr(obj, "owner", None)
        owner_id = getattr(owner_id, "id", owner_id)
        return owner_id == user.id
