from django.urls import path

from . import views

urlpatterns = [
    path("venue", views.create_venue),
    path("courts", views.add_courts),
    path("complete", views.complete),
]
