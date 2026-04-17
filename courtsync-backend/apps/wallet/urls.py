from django.urls import path

from . import views

urlpatterns = [
    path("", views.get_wallet),
    path("topup", views.topup),
]
