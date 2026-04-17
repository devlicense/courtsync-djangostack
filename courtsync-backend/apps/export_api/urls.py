from django.urls import path

from . import views

urlpatterns = [
    path("receipt/<str:booking_id>", views.receipt),
    path("bulk-upload", views.bulk_upload),
]
