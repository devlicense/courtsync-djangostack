# CourtSync API — Django + DRF + MongoEngine

Python port of the CourtSync badminton-court booking API, using Django 5 + Django REST Framework + MongoEngine. This is a **learning product**: the backend ships with ~25 intentionally planted bugs (BE-01 … BE-25). Your job as a student is to find and fix them.

## Stack

| Layer | Choice |
|---|---|
| Framework | Django 5.1 |
| REST | Django REST Framework 3.15 |
| MongoDB ODM | MongoEngine 0.29 |
| JWT | PyJWT (manual encode/decode in `apps/shared/authentication.py`) |
| Password hashing | `django.contrib.auth.hashers` (imported but **not wired up** — BE-01) |
| Settings | `django-environ` + `.env` |
| CORS | `django-cors-headers` |
| Python | 3.11+ |

## Quick start

```bash
# 1. Clone & enter
cd djangostack/courtsync-backend

# 2. Virtual env
python -m venv .venv
source .venv/bin/activate         # macOS / Linux
.venv\Scripts\activate            # Windows

# 3. Install deps
pip install -r requirements.txt

# 4. Configure env
cp .env.example .env
# edit .env — at minimum set MONGODB_URI

# 5. Seed the DB (50 users, 10 venues, 30 courts, ~7k slots, ~200 bookings, …)
python manage.py seed

# 6. Run the server on port 5000 (matches the frontend's baseURL)
python manage.py runserver 5000
```

The API is now reachable at `http://localhost:5000/api/...`.

## Test credentials (seeded)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@courtsync.com` | `admin123` |
| Owner | `owner1@courtsync.com` | `owner123` |
| Player | `player1@courtsync.com` | `player123` |

## Project layout

```
courtsync/              # Django project (settings, urls, asgi, wsgi)
apps/
  users/                # /api/auth/* and /api/users/*
  venues/               # /api/venues/*
  courts/               # /api/courts/*
  slots/                # /api/slots/*
  bookings/             # /api/bookings/*
  payments/             # /api/payments/*
  reviews/              # /api/reviews/*
  wallet/               # /api/wallet/*
  notifications/        # /api/notifications/*
  admin_panel/          # /api/admin/*       (renamed to avoid Django's admin)
  analytics/            # /api/analytics/*
  onboarding/           # /api/onboarding/*
  search/               # /api/search/*
  mock/                 # /api/mock/*
  export_api/           # /api/export/*     (renamed to avoid reserved word)
  shared/               # authentication, permissions, renderer, utils
scripts/
  seed.py               # Standalone seeder (also runnable via `manage.py seed`)
```

## Caveats

- **Django ORM is bypassed.** MongoEngine handles all data persistence directly against MongoDB. We don't use `django.db.models`, so `makemigrations` / `migrate` won't touch app data — there's nothing to migrate. Internal Django tables (sessions, auth) are also disabled: we don't use `django.contrib.auth` for user management.
- **Django Admin doesn't work out of the box.** The built-in admin site requires Django ORM models; since we use MongoEngine documents, the admin is not enabled. If you want a model browser, use Mongo Compass or Studio 3T.
- **Port 5000, not 8000.** The frontend targets `http://localhost:5000/api/...`. Always run `python manage.py runserver 5000`.
- **Response envelope.** A custom DRF renderer in `apps/shared/renderers.py` wraps every JSON body as `{"success": bool, "data": ...}`. Error responses come from a custom exception handler in `apps/shared/exceptions.py`.

## The bug hunt

Every intentional defect is tagged inline with a comment like:

```python
# BUG: BE-04 — generator skips the outer date loop; off-by-one on end_time.
```

There are 25 of them. Start from `apps/users/views.py` (BE-01), then fan out.

## Production notes

- Use `gunicorn courtsync.wsgi:application --bind 0.0.0.0:5000 --workers 4` instead of `runserver`.
- Set `DEBUG=False`, rotate `DJANGO_SECRET_KEY` and `JWT_SECRET`.
- Configure `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` for your domain.
