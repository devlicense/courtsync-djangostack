"""Auth + user views.

Port of `routes/auth.routes.js` and `routes/user.routes.js`.

Intentional bugs:
  * BE-01 — plaintext password on register/login. `make_password` and
    `check_password` are imported at the top of this module but never
    actually called. That's the tell.
  * BE-03 — access tokens live for 24h (see `_sign_access_token`) and
    `/refresh` can never succeed because login never stores a refresh
    token on the user.
"""

from __future__ import annotations

import hashlib
import secrets
from datetime import datetime, timedelta

import jwt
from django.conf import settings
# BUG: BE-01 — `make_password`/`check_password` imported but NOT used.
from django.contrib.auth.hashers import check_password, make_password  # noqa: F401
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.shared.utils import send_email

from .models import User
from .serializers import (
    ForgotPasswordSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
)


# ─── token helper ─────────────────────────────────────────

def _sign_access_token(user_id: str, role: str) -> str:
    # BUG: BE-03 — 24h access token, no refresh rotation.
    exp = datetime.utcnow() + timedelta(hours=settings.JWT_ACCESS_TTL_HOURS)
    payload = {"userId": str(user_id), "role": role, "exp": exp}
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


# ─── views ────────────────────────────────────────────────

@api_view(["POST"])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    # BUG: BE-01 — password stored as plaintext. Should be:
    #   password=make_password(data["password"])
    user = User(
        name=data["name"],
        email=data["email"],
        password=data["password"],
        role=data.get("role") or "player",
    )
    user.save()

    token = _sign_access_token(user.id, user.role)

    send_email(
        to=data["email"],
        subject="Welcome to CourtSync!",
        body=f"Hi {data['name']}, welcome to CourtSync! Start booking courts today.",
        type="welcome",
    )

    return Response(
        {
            "success": True,
            "data": {
                "user": {
                    "_id": str(user.id),
                    "name": user.name,
                    "email": user.email,
                    "role": user.role,
                },
                "token": token,
            },
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
def login(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    user = User.objects(email=data["email"]).first()
    if user is None:
        return Response(
            {"success": False, "message": "Invalid credentials"},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    # BUG: BE-01 — plaintext compare. Should be `check_password(data["password"], user.password)`.
    if user.password != data["password"]:
        return Response(
            {"success": False, "message": "Invalid credentials"},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    access_token = _sign_access_token(user.id, user.role)

    return Response(
        {
            "success": True,
            "data": {
                "user": {
                    "_id": str(user.id),
                    "name": user.name,
                    "email": user.email,
                    "role": user.role,
                    "avatar": user.avatar,
                    "phone": user.phone,
                },
                "accessToken": access_token,
            },
        }
    )


@api_view(["POST"])
def refresh_token(request):
    # BUG: BE-03 — login never populates `refreshToken` on the user, so this
    # endpoint is effectively dead code. It would need cookie handling + a
    # separate refresh-token secret + rotation.
    refresh = request.COOKIES.get("refreshToken")
    if not refresh:
        return Response(
            {"success": False, "message": "No refresh token"},
            status=status.HTTP_401_UNAUTHORIZED,
        )
    user = User.objects(refreshToken=refresh).first()
    if user is None:
        return Response(
            {"success": False, "message": "Invalid refresh token"},
            status=status.HTTP_401_UNAUTHORIZED,
        )
    access_token = _sign_access_token(user.id, user.role)
    return Response({"success": True, "data": {"accessToken": access_token}})


@api_view(["POST"])
def forgot_password(request):
    serializer = ForgotPasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user = User.objects(email=serializer.validated_data["email"]).first()
    if user is None:
        # Don't reveal whether the email exists.
        return Response({"success": True, "message": "If email exists, reset link sent"})

    raw = secrets.token_hex(32)
    user.resetPasswordToken = hashlib.sha256(raw.encode()).hexdigest()
    user.resetPasswordExpiry = datetime.utcnow() + timedelta(minutes=30)
    user.save()

    reset_link = f"{settings.FRONTEND_URL}/reset-password/{raw}"
    send_email(
        to=user.email,
        subject="Password Reset - CourtSync",
        body=(
            f'<p>You requested a password reset for your CourtSync account.</p>'
            f'<p>Click the link below to reset your password:</p>'
            f'<p><a href="{reset_link}" style="color:#6366f1;font-weight:600;">{reset_link}</a></p>'
            f'<p>This link expires in 30 minutes. If you didn\'t request this, ignore this email.</p>'
        ),
        type="password_reset",
        metadata={"resetToken": raw, "resetLink": reset_link},
    )

    return Response({"success": True, "message": "If email exists, reset link sent"})


@api_view(["POST"])
def reset_password(request, token: str):
    serializer = ResetPasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    hashed = hashlib.sha256(token.encode()).hexdigest()
    user = User.objects(
        resetPasswordToken=hashed,
        resetPasswordExpiry__gt=datetime.utcnow(),
    ).first()
    if user is None:
        return Response(
            {"success": False, "message": "Invalid or expired reset token"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # BUG: BE-01 — still storing plaintext here.
    user.password = serializer.validated_data["password"]
    user.resetPasswordToken = None
    user.resetPasswordExpiry = None
    user.save()

    return Response({"success": True, "message": "Password reset successful"})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response({"success": True, "data": {"user": request.user.to_public_dict()}})


@api_view(["PUT"])
@permission_classes([IsAuthenticated])
def update_profile(request):
    serializer = ProfileUpdateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = request.user
    for field, value in serializer.validated_data.items():
        setattr(user, field, value)
    user.save()
    return Response({"success": True, "data": {"user": user.to_public_dict()}})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout(request):
    response = Response({"success": True, "message": "Logged out"})
    response.delete_cookie("refreshToken")
    return response


# ─── /api/users/* ─────────────────────────────────────────

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def profile(request):
    return Response({"success": True, "data": {"user": request.user.to_public_dict()}})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def bookings_stats(request):
    from apps.bookings.models import Booking

    today = datetime.utcnow().date().isoformat()
    upcoming = Booking.objects(
        user=request.user.id,
        status__in=["confirmed", "pending"],
        bookingDate__gte=today,
    ).count()
    total = Booking.objects(user=request.user.id).count()
    completed = Booking.objects(user=request.user.id, status="completed").count()
    return Response(
        {"success": True, "data": {"upcoming": upcoming, "total": total, "completed": completed}}
    )
