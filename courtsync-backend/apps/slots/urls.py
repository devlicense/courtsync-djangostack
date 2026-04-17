from django.urls import path

from . import views

urlpatterns = [
    path("court/<str:court_id>", views.slots_by_court),
    path("venue/<str:venue_id>", views.slots_by_venue),
    path("generate", views.generate_slots),
    path("<str:slot_id>/lock", views.lock_slot),
]
