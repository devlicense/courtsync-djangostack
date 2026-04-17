from django.urls import path

from . import views

urlpatterns = [
    path("venues", views.search_venues),
    path("similar/<str:venue_id>", views.similar_venues),
]
