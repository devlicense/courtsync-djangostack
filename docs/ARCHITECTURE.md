# Architecture — Django Stack

A quick map of how the Python/Django code is organized. This is the Django counterpart to MERN's `ARCHITECTURE.md`.

---

## Top-level structure

```
djangostack/
├── courtsync-backend/              Django 5.1 + DRF + MongoEngine
│   ├── manage.py                   Django entry point
│   ├── requirements.txt
│   ├── .env.example
│   ├── courtsync/                  Project (settings, urls, wsgi, asgi)
│   │   ├── settings.py
│   │   ├── urls.py                 Mounts /api/* to apps
│   │   ├── asgi.py
│   │   └── wsgi.py
│   ├── apps/                       One app per resource (feature-based)
│   │   ├── users/                  Auth, register, login, profile
│   │   ├── venues/
│   │   ├── courts/
│   │   ├── slots/
│   │   ├── bookings/
│   │   ├── payments/
│   │   ├── reviews/
│   │   ├── wallet/
│   │   ├── notifications/
│   │   ├── admin_panel/            (avoid Django's admin namespace)
│   │   ├── analytics/
│   │   ├── onboarding/
│   │   ├── search/
│   │   ├── mock/
│   │   ├── export_api/
│   │   └── shared/                 Cross-cutting utilities
│   │       ├── authentication.py   Custom MongoEngine JWT backend
│   │       ├── exceptions.py       DRF exception handler
│   │       ├── permissions.py      IsAdmin, IsOwner, IsPlayer
│   │       └── utils/              pricing, slot_generator, hmac, send_email
│   └── scripts/
│       └── seed.py                 Run: python -m scripts.seed
│
├── courtsync-frontend/             IDENTICAL to merstack/courtsync-frontend/
└── docs/
```

Each Django "app" is a self-contained unit with:
- `models.py` — MongoEngine Document classes
- `serializers.py` — DRF Serializers (validate + shape responses)
- `views.py` — APIViews or ViewSets (handlers)
- `urls.py` — URL patterns for this app
- `permissions.py` (optional) — custom permission classes
- `apps.py` — Django app config

---

## Backend

### Request lifecycle

```
Request → CORS middleware → DRF APIView dispatch →
  Custom JWT authentication class → sets request.user (MongoEngine User doc) →
  Permission check (DRF permission_classes) →
    view method (get/post/put/delete) →
      Serializer.is_valid() →
      MongoEngine queries (Document.objects.filter(...)) →
      Response({"success": True, "data": ...}) →
  DRF exception handler (on raise) → Response({"success": False, "message": ...})
```

### Models (11 total)

MongoEngine Documents live in each app's `models.py`:

| Model | File | Purpose |
|---|---|---|
| `User` | `apps/users/models.py` | Auth subject — players, owners, admins |
| `Venue` | `apps/venues/models.py` | A facility with courts |
| `Court` | `apps/courts/models.py` | A bookable court |
| `Slot` | `apps/slots/models.py` | Specific time slot on a court |
| `Booking` | `apps/bookings/models.py` | A player's reservation |
| `Payment` | `apps/payments/models.py` | Payment record |
| `SplitPayment` | `apps/payments/models.py` | Multi-payer booking |
| `Review` | `apps/reviews/models.py` | Venue review |
| `Notification` | `apps/notifications/models.py` | In-app notification |
| `MockEmail` | `apps/mock/models.py` | Mock-sent emails |
| `Holiday` | `apps/analytics/models.py` | Holiday calendar for dynamic pricing |

### MongoEngine Document example

```python
from mongoengine import Document, StringField, EmailField, BooleanField, ReferenceField

class User(Document):
    name = StringField(required=True, max_length=100)
    email = StringField(required=True)  # BUG: BE-01 — no unique=True
    password = StringField(required=True)  # BUG: BE-01 — stored plaintext
    role = StringField(choices=['player', 'owner', 'admin'], default='player')
    is_verified = BooleanField(default=False)
    # ... more fields

    meta = {
        'collection': 'users',
        'indexes': [
            # BUG: BE-01 — no unique index on email
        ]
    }
```

### Route organization

Django uses URL patterns. Each app exposes its own `urls.py`:

```python
# courtsync/urls.py (project level)
from django.urls import path, include

urlpatterns = [
    path('api/auth/', include('apps.users.urls')),
    path('api/venues/', include('apps.venues.urls')),
    path('api/bookings/', include('apps.bookings.urls')),
    # ... 16 apps total
]
```

```python
# apps/venues/urls.py
from django.urls import path
from .views import VenueListView, VenueDetailView

urlpatterns = [
    path('', VenueListView.as_view(), name='venue-list'),
    path('<str:pk>/', VenueDetailView.as_view(), name='venue-detail'),
]
```

### View handlers (DRF)

```python
# apps/venues/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from apps.shared.permissions import IsOwnerOrAdmin
from .models import Venue
from .serializers import VenueSerializer

class VenueListView(APIView):
    def get(self, request):
        city = request.GET.get('city')
        filter_dict = {}
        # BUG: BE-05 — hardcoded 'Mumbai' ignores the query param
        filter_dict['address__city'] = 'Mumbai'
        venues = Venue.objects.filter(**filter_dict)
        return Response({
            'success': True,
            'data': {'venues': VenueSerializer(venues, many=True).data}
        })

    def post(self, request):
        # BUG: BE-02 — missing IsOwnerOrAdmin permission
        # permission_classes = [IsAuthenticated, IsOwnerOrAdmin]  # <-- should be
        ...
```

### Authentication

Custom `MongoEngineJWTAuthentication` class in `apps/shared/authentication.py`:

```python
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
import jwt
from django.conf import settings
from apps.users.models import User

class MongoEngineJWTAuthentication(BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return None
        token = auth_header.split(' ')[1]
        try:
            payload = jwt.decode(token, settings.JWT_SECRET, algorithms=['HS256'])
            user = User.objects.get(id=payload['userId'])
            return (user, None)
        except (jwt.InvalidTokenError, User.DoesNotExist):
            raise AuthenticationFailed('Invalid token')
```

Configure globally in `settings.py`:

```python
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'apps.shared.authentication.MongoEngineJWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'EXCEPTION_HANDLER': 'apps.shared.exceptions.api_exception_handler',
}
```

### Permissions

Custom permission classes in `apps/shared/permissions.py`:

```python
from rest_framework.permissions import BasePermission

class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.role == 'admin')

class IsOwner(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.role in ['owner', 'admin'])
```

Use in views:

```python
class AdminStatsView(APIView):
    # BUG: BE-14 — missing IsAdmin; any authenticated user can hit this
    permission_classes = [IsAuthenticated]  # <-- should be [IsAuthenticated, IsAdmin]
    def get(self, request):
        ...
```

### Error handling

Custom DRF exception handler in `apps/shared/exceptions.py`:

```python
from rest_framework.views import exception_handler
from rest_framework.response import Response

def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is not None:
        response.data = {
            'success': False,
            'message': response.data.get('detail', str(response.data)),
        }
        return response
    # Non-DRF exceptions: safe 500
    return Response({'success': False, 'message': 'Something went wrong'}, status=500)
```

### Utilities

`apps/shared/utils/`:

| File | Purpose |
|---|---|
| `pricing.py` | `calculate_price` + `calculate_refund` |
| `slot_generator.py` | Generate slots for a court over a date range |
| `hmac_util.py` | HMAC-SHA256 signing/verification |
| `send_email.py` | Creates MockEmail document |

### Seed

`python -m scripts.seed` wipes collections and populates:

- 50 users, 10 venues, 30 courts, 500+ slots, 200 bookings, 200 payments, 100 reviews, 50 notifications, 10 holidays, 50 mock emails.

Same credentials as MERN.

---

## Frontend

Identical to MERN. See `merstack/docs/ARCHITECTURE.md` for the frontend architecture. Only difference: `NEXT_PUBLIC_API_URL` points at the Django backend (same port 5000).

---

## Database patterns

### References

MongoEngine uses `ReferenceField`:

```python
class Booking(Document):
    user = ReferenceField(User, required=True)
    venue = ReferenceField(Venue, required=True)
    slot = ReferenceField(Slot, required=True)
```

Dereference:

```python
booking = Booking.objects.get(id=booking_id)
booking.user  # already dereferenced to User doc
```

To avoid N+1 queries, use `select_related()` (MongoEngine equivalent) or manually prefetch.

### Indexes

Defined in `meta`:

```python
class Slot(Document):
    ...
    meta = {
        'collection': 'slots',
        'indexes': [
            {'fields': ['court', 'date', 'startTime'], 'unique': True},
        ]
    }
```

### Transactions

MongoEngine supports transactions via PyMongo session:

```python
from mongoengine import connection

with connection.get_connection().start_session() as session:
    with session.start_transaction():
        booking.save(session=session)
        slot.save(session=session)
        # commits on exit
```

Used for onboarding + split-payment completion.

---

## External services

Same as MERN — MongoDB Atlas required, Redis optional, no payment gateway / email / file storage (all mocked).

---

## Conventions & gotchas

### ObjectId comparison

MongoEngine returns `bson.ObjectId`. Compare as strings:

```python
# ❌ wrong
if booking.user == user: ...

# ✅ right
if str(booking.user.id) == str(user.id): ...
```

### Dates

- `Slot.date` is `StringField` in `YYYY-MM-DD`
- Other timestamps: `DateTimeField(default=datetime.utcnow)`

### Async

Django is synchronous by default. Views are sync functions. MongoEngine is sync (uses PyMongo, not Motor). For async, you'd need Django 4.1+ async views + Motor directly — we don't do that here for simplicity.

### Settings

Uses `django-environ` — env vars flow through `settings.py`:

```python
import environ
env = environ.Env()
environ.Env.read_env()

SECRET_KEY = env('DJANGO_SECRET_KEY')
JWT_SECRET = env('JWT_SECRET')
MONGODB_URI = env('MONGODB_URI')
```

Configure MongoEngine connection at app start:

```python
# courtsync/settings.py
from mongoengine import connect
connect(host=env('MONGODB_URI'))
```

### Response shape

Every view returns `Response({"success": True|False, "data": ..., "message": ...})`. We wrap manually because standard DRF returns bare payloads.

### No Django Admin

MongoEngine doesn't play with `django.contrib.admin`. The admin interface is disabled in `settings.py`. Use MongoDB Compass or the custom admin endpoints instead.

---

## Coming from MERN?

| Express/Mongoose | Django/DRF/MongoEngine |
|---|---|
| Route file per resource | Django app per resource |
| `router.get('/path', handler)` | `path('/path', View.as_view())` |
| `authenticate` middleware | `authentication_classes = [...]` on view |
| `authorize('admin')` | `permission_classes = [IsAdmin]` |
| `req.user` | `request.user` (same) |
| `res.json(...)` | `Response({...})` |
| `throw new AppError(...)` | `raise APIException(...)` or `raise NotFound(...)` |
| Mongoose schema | `class X(Document)` — MongoEngine |
| `Model.findById(id)` | `Model.objects.get(id=id)` |
| `Model.find(filter)` | `Model.objects.filter(**filter)` |
| `populate()` | automatic via `ReferenceField` |
| Express middleware | Django middleware or DRF auth/permission classes |
| `npm run seed` | `python -m scripts.seed` |

Bugs translate — same conceptual issue, different syntax + framework idiom.
