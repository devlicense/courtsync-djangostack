from django.urls import path

from . import views

urlpatterns = [
    path("", views.create_court),
    path("<str:court_id>", views.court_detail),
]
