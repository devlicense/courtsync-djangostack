from django.urls import path

from . import views

urlpatterns = [
    path("stats", views.stats),
    path("revenue", views.revenue),
    path("bookings", views.bookings_analytics),
    path("users", views.list_users),
    path("users/<str:user_id>", views.update_user),
    path("users/<str:user_id>/role", views.update_user_role),
    path("reviews", views.flagged_reviews),
    path("reviews/<str:review_id>/approve", views.approve_review),
    path("reviews/<str:review_id>/hide", views.hide_review),
    path("peak-hours", views.peak_hours),
    path("top-venues", views.top_venues),
    path("audit-logs", views.audit_logs),
    path("webhooks", views.webhooks),
]
