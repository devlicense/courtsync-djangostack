from django.urls import path

from . import views

urlpatterns = [
    path("create-order", views.create_order),
    path("verify", views.verify_payment),
    path("webhook", views.webhook),
    path("<str:payment_id>/refund", views.refund),
    path("split", views.split),
    path("split/<str:split_id>", views.get_split),
]
