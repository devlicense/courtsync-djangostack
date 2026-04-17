"""URL routes for /api/auth/*."""

from django.urls import path

from . import views

urlpatterns = [
    path("register", views.register),
    path("login", views.login),
    path("refresh", views.refresh_token),
    path("forgot-password", views.forgot_password),
    path("reset-password/<str:token>", views.reset_password),
    path("me", views.me),
    path("profile", views.update_profile),
    path("logout", views.logout),
]
