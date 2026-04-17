from django.urls import path

from . import views

urlpatterns = [
    path("payment", views.mock_payment),
    path("payment/process", views.process_payment),
    path("emails", views.list_emails),
]
