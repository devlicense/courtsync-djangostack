from django.urls import path

from . import views

urlpatterns = [
    path("owner/revenue", views.owner_revenue),
    path("owner/bookings", views.owner_bookings),
    path("owner/peak-hours", views.owner_peak_hours),
    path("owner/occupancy", views.owner_occupancy),
    path("owner/venues", views.owner_venues),
]
