"""Django settings for CourtSync.

We deliberately skip Django ORM apps because MongoEngine owns all persistence.
That means no `django.contrib.auth`, no `admin`, no `sessions`, no `contenttypes` —
and so no `migrate` is required for app data.
"""

from pathlib import Path

import environ
import mongoengine


BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env(
    DEBUG=(bool, True),
    PORT=(int, 5000),
)
environ.Env.read_env(BASE_DIR / ".env")


SECRET_KEY = env(
    "DJANGO_SECRET_KEY",
    default="django-insecure-dev-only-do-not-use-in-prod",
)
DEBUG = env.bool("DEBUG", default=True)
ALLOWED_HOSTS = ["*"] if DEBUG else env.list("ALLOWED_HOSTS", default=[])


# ─── App registry ─────────────────────────────────────────
# Only the strict minimum of Django contrib — we don't rely on Django ORM.
INSTALLED_APPS = [
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",

    # Local apps
    "apps.shared",
    "apps.users",
    "apps.venues",
    "apps.courts",
    "apps.slots",
    "apps.bookings",
    "apps.payments",
    "apps.reviews",
    "apps.wallet",
    "apps.notifications",
    "apps.admin_panel",
    "apps.analytics",
    "apps.onboarding",
    "apps.search",
    "apps.mock",
    "apps.export_api",
]


MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
]


ROOT_URLCONF = "courtsync.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {"context_processors": []},
    },
]

WSGI_APPLICATION = "courtsync.wsgi.application"
ASGI_APPLICATION = "courtsync.asgi.application"


# Django requires a DATABASES setting; we use the in-memory sqlite stub so
# any accidental ORM use fails loudly. Real data lives in MongoDB via
# MongoEngine (connected below).
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}


# ─── MongoEngine ──────────────────────────────────────────
MONGODB_URI = env("MONGODB_URI", default="mongodb://localhost:27017/courtsync")
mongoengine.connect(host=MONGODB_URI, alias="default")


# ─── DRF ──────────────────────────────────────────────────
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "apps.shared.authentication.MongoEngineJWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.AllowAny",
    ],
    "DEFAULT_RENDERER_CLASSES": [
        "apps.shared.renderers.EnvelopeJSONRenderer",
    ],
    "EXCEPTION_HANDLER": "apps.shared.exceptions.envelope_exception_handler",
    "UNAUTHENTICATED_USER": None,
}


# ─── CORS ─────────────────────────────────────────────────
FRONTEND_URL = env("FRONTEND_URL", default="http://localhost:3000")
CORS_ALLOWED_ORIGINS = [FRONTEND_URL]
CORS_ALLOW_CREDENTIALS = True


# ─── Auth / JWT ───────────────────────────────────────────
JWT_SECRET = env("JWT_SECRET", default="courtsync-dev-secret-change-me")
JWT_ALGORITHM = "HS256"
# BUG: BE-03 — access tokens live for 24h and there's no working refresh
# rotation. Should be ~15m with a separate refresh token.
JWT_ACCESS_TTL_HOURS = 24


# ─── Misc ─────────────────────────────────────────────────
PAYMENT_SECRET = env("PAYMENT_SECRET", default="courtsync-payment-mock-secret")
REDIS_URL = env("REDIS_URL", default="")
DJANGO_PORT = env.int("PORT", default=5000)

APPEND_SLASH = False


LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
