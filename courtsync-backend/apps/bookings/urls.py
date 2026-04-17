from django.urls import path

from . import views

urlpatterns = [
    path("", views.bookings_root),
    path("recurring", views.recurring_booking),
    path("<str:booking_id>", views.booking_detail),
    path("<str:booking_id>/cancel", views.cancel_booking),
]
