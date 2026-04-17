"""Custom DRF authentication backed by MongoEngine.

DRF's built-in auth classes all expect a Django ORM user model. Since our
User is a MongoEngine Document, we roll a small JWT-decode + MongoEngine-load
auth class that conforms to DRF's `(user, auth)` contract.
"""

from __future__ import annotations

import jwt
from django.conf import settings
from rest_framework import authentication, exceptions

from apps.users.models import User


class MongoEngineJWTAuthentication(authentication.BaseAuthentication):
    """Decode `Authorization: Bearer <token>` and return the MongoEngine user.

    Intentionally forgiving — a missing header simply means "anonymous", and
    DRF's `IsAuthenticated` will reject the request at the permission layer.
    """

    keyword = "Bearer"

    def authenticate(self, request):
        header = request.META.get("HTTP_AUTHORIZATION", "")
        if not header:
            return None

        parts = header.split()
        if len(parts) != 2 or parts[0] != self.keyword:
            return None

        token = parts[1]
        try:
            payload = jwt.decode(
                token,
                settings.JWT_SECRET,
                algorithms=[settings.JWT_ALGORITHM],
            )
        except jwt.ExpiredSignatureError as exc:
            raise exceptions.AuthenticationFailed("Token expired") from exc
        except jwt.InvalidTokenError as exc:
            raise exceptions.AuthenticationFailed("Invalid token") from exc

        user_id = payload.get("userId")
        if not user_id:
            raise exceptions.AuthenticationFailed("Token missing userId")

        user = User.objects(id=user_id).first()
        if user is None:
            raise exceptions.AuthenticationFailed("User not found")

        # Tag the user object so `request.user.is_authenticated` works and
        # permission classes can introspect the role.
        user.is_authenticated = True  # MongoEngine docs default this to False
        return (user, token)

    def authenticate_header(self, request):  # pragma: no cover
        return self.keyword
