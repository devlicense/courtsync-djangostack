from django.urls import path

from . import views

urlpatterns = [
    path("", views.create_review),
    path("venue/<str:venue_id>", views.reviews_by_venue),
    path("search", views.search_reviews),
    path("<str:review_id>/flag", views.flag_review),
    path("<str:review_id>/moderate", views.moderate_review),
]
