# CourtSync — Django Stack (Python)

A full-stack badminton court booking platform, built as a **realistic buggy codebase** for students to learn by fixing. Same product as the MERN version, same database, same frontend — but the backend is **Django + DRF + MongoEngine** instead of Express + Mongoose.

Fork it, clone it, get it running, then pick up tickets one by one.

---

## What's inside

```
djangostack/
├── courtsync-backend/          Django 5.1 + DRF + MongoEngine (MongoDB)
├── courtsync-frontend/         Next.js 16 (App Router) + Tailwind + Shadcn
└── docs/
    ├── API.md                  Full API reference — identical contract to MERN
    ├── FEATURES.md             Product features + user roles + main flows
    ├── ARCHITECTURE.md         Django-specific code organization + patterns
    └── SEED_DATA.md            Seed accounts + sample data overview
```

---

## The stack

| Layer | Choice | Why |
|---|---|---|
| **Database** | MongoDB Atlas | Shared with MERN / FastAPI stacks |
| **Cache / Locks** | Upstash Redis | Optional — distributed slot locks, rate limits |
| **Backend** | Django 5.1 + Python 3.11+ | Most popular Python web framework, biggest community |
| **REST** | Django REST Framework (DRF) | Industry standard for Django APIs |
| **MongoDB ODM** | MongoEngine | Replaces Django ORM for MongoDB (Django ORM is SQL-only) |
| **Frontend** | Next.js 16 (App Router) | Identical to MERN frontend — swap backends via env var |
| **Auth** | JWT via `djangorestframework-simplejwt` | Standard pattern |

---

## ⚠️ Django with MongoDB — what to expect

**Django was designed for SQL.** Using it with MongoDB requires bypassing parts of Django. Here's what you lose and what you keep:

| Feature | Status |
|---|---|
| Django ORM | ❌ Not used — MongoEngine replaces it |
| Django Admin | ❌ Not available for MongoEngine documents |
| Django migrations | ❌ Not needed for MongoDB |
| DRF Serializers, ViewSets, Pagination | ✅ All work |
| DRF Permissions | ✅ Works |
| Django middleware | ✅ Works |
| Django URL routing | ✅ Works |
| DRF browsable API | ✅ Works |
| Django settings / management commands | ✅ Works |

**Why MongoEngine and not Djongo?** Djongo (a different library that keeps Django ORM over MongoDB) has stalled maintenance. MongoEngine is actively maintained and is how most production Django-MongoDB apps are built.

---

## Prerequisites

- **Python 3.11+** — [python.org](https://www.python.org/downloads/) or [pyenv](https://github.com/pyenv/pyenv)
- **Node.js 20+** (for the frontend)
- **A MongoDB Atlas account** (free M0 cluster is enough)
- **Git**

---

## First-time setup

### 1. Clone the repo

```bash
git clone <your-fork-url> djangostack
cd djangostack
```

### 2. Spin up MongoDB Atlas

Same instructions as the MERN stack — see `docs/SEED_DATA.md`. You can even point this backend at the same cluster as MERN.

### 3. Backend setup

```bash
cd courtsync-backend

# Create a virtual environment
python -m venv .venv
source .venv/bin/activate  # or `.\.venv\Scripts\activate` on Windows

# Install dependencies
pip install -r requirements.txt

# Copy env template
cp .env.example .env
```

Open `.env` and fill in:

```ini
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/courtsync
JWT_SECRET=courtsync-dev-secret-change-me
DJANGO_SECRET_KEY=django-insecure-replace-me
FRONTEND_URL=http://localhost:3000
PORT=5000
```

Seed + run:

```bash
python -m scripts.seed               # populates sample data
python manage.py runserver 5000      # starts on port 5000
```

You should see:
```
Starting development server at http://127.0.0.1:5000/
🏸 CourtSync API ready
```

### 4. Frontend setup

In a new terminal:

```bash
cd courtsync-frontend
cp .env.example .env.local
```

Open `.env.local`:

```ini
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Install and run:

```bash
npm install
npm run dev     # starts on port 3000
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Log in with seeded accounts

Same accounts as the MERN stack:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@courtsync.com` | `admin123` |
| Owner | `owner1@courtsync.com` | `owner123` |
| Player | `player1@courtsync.com` | `player123` |

---

## Useful commands

### Backend

```bash
python manage.py runserver 5000       # dev with auto-reload
python -m scripts.seed                 # wipe + reseed
python manage.py shell                 # Django shell for ad-hoc queries
python manage.py test                  # run tests
```

### Frontend

```bash
npm run dev         # Turbopack dev server on :3000
npm run build       # production build
npm run lint        # eslint
```

---

## Troubleshooting

<details>
<summary><strong>Backend won't connect to Mongo</strong></summary>

- Check `MONGODB_URI` in `.env` — include `/courtsync` at the end
- Atlas Network Access — your IP must be allowlisted
- URL-encode special chars in the password
</details>

<details>
<summary><strong>ImportError: No module named 'mongoengine'</strong></summary>

- Make sure your virtualenv is activated
- Re-run `pip install -r requirements.txt`
- Check Python version: `python --version` should be 3.11 or higher
</details>

<details>
<summary><strong>CORS errors from frontend</strong></summary>

- Verify `FRONTEND_URL` in backend `.env` matches your frontend port
- Check `CORS_ALLOWED_ORIGINS` in `courtsync/settings.py`
- Restart the backend after changing env vars
</details>

<details>
<summary><strong>Port already in use</strong></summary>

Kill the stale process. Windows: `netstat -ano | findstr :5000` → `taskkill /PID <pid> /F`. Mac/Linux: `lsof -i :5000` → `kill -9 <pid>`.
</details>

---

## Docs

- **[docs/API.md](docs/API.md)** — All REST endpoints (identical contract to MERN)
- **[docs/FEATURES.md](docs/FEATURES.md)** — What the app does, user perspective
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — Django-specific code organization, patterns, gotchas
- **[docs/SEED_DATA.md](docs/SEED_DATA.md)** — Seed accounts, sample data

---

## Why Django?

This stack is for students who want classical Python web development. Django is:

- **Most popular Python web framework** — biggest job market, biggest community
- **"Batteries included"** — auth, admin, ORM, forms, migrations (most of which you don't use with MongoDB, but you'll see the patterns)
- **DRF is the standard REST layer** — every Python backend dev has touched it
- **Conventional** — if you've seen one Django project, you've seen them all

If you've done the MERN version, this stack will feel conceptually identical (same routes, DB, frontend) but **much more structured** — Django's apps-per-resource pattern is strict.

---

## A note on "bugs"

Some things are intentionally broken or incomplete. Don't fix bugs you weren't assigned — other students are working on them. Stay inside your ticket's scope.

Happy shipping. 🏸🐍
