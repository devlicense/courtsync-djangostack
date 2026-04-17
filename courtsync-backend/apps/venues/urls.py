from django.urls import path

from . import views

urlpatterns = [
    path("", views.venues_root),
    path("<str:venue_id>", views.venue_detail),
    path("<str:venue_id>/photos", views.upload_photos),
    path("<str:venue_id>/courts", views.venue_courts),
    path("<str:venue_id>/courts/<str:court_id>", views.delete_venue_court),
    path("<str:venue_id>/slots/generate", views.generate_venue_slots),
    path("<str:venue_id>/reviews", views.venue_reviews),
]
