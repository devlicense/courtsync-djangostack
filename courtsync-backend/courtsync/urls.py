"""Root URL configuration — mounts every app under /api/<name>/.

We include each app twice: once at `api/<name>` (matches `/api/venues` with
no trailing slash — how the MERN API is called) and once at `api/<name>/`
(matches any nested path like `/api/venues/abc`). This keeps the frontend
happy whether it adds a trailing slash or not.
"""

from datetime import datetime

from django.http import JsonResponse
from django.urls import include, path


def health(_request):
    return JsonResponse({"status": "ok", "timestamp": datetime.utcnow().isoformat()})


def _mount(prefix: str, module: str):
    return [path(prefix, include(module)), path(prefix + "/", include(module))]


urlpatterns = [
    path("api/health", health),
    *_mount("api/auth", "apps.users.auth_urls"),
    *_mount("api/users", "apps.users.urls"),
    *_mount("api/venues", "apps.venues.urls"),
    *_mount("api/courts", "apps.courts.urls"),
    *_mount("api/slots", "apps.slots.urls"),
    *_mount("api/bookings", "apps.bookings.urls"),
    *_mount("api/payments", "apps.payments.urls"),
    *_mount("api/reviews", "apps.reviews.urls"),
    *_mount("api/wallet", "apps.wallet.urls"),
    *_mount("api/notifications", "apps.notifications.urls"),
    *_mount("api/admin", "apps.admin_panel.urls"),
    *_mount("api/analytics", "apps.analytics.urls"),
    *_mount("api/onboarding", "apps.onboarding.urls"),
    *_mount("api/search", "apps.search.urls"),
    *_mount("api/mock", "apps.mock.urls"),
    *_mount("api/export", "apps.export_api.urls"),
]
