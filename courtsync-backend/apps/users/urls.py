"""URL routes for /api/users/*."""

from django.urls import path

from . import views

urlpatterns = [
    path("profile", views.profile),
    path("bookings/stats", views.bookings_stats),
]
