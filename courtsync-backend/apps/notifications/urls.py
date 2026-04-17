from django.urls import path

from . import views

urlpatterns = [
    path("", views.list_notifications),
    path("read-all", views.mark_all_read),
    path("<str:notif_id>/read", views.mark_read),
]
