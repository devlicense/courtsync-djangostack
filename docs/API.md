# API Reference

All endpoints are served from the backend on port `5000` under the `/api` prefix. Base URL in dev: `http://localhost:5000/api`.

## Conventions

- **JSON everywhere.** Request and response bodies are `application/json` (exceptions: `multipart/form-data` for photo uploads, SSE for event streams).
- **Response shape.** Success: `{ success: true, data: { ... } }`. Error: `{ success: false, message: "..." }` (see FS-06 for structured error codes — in flight).
- **Auth.** Most endpoints require `Authorization: Bearer <JWT>` header. The JWT is returned by `POST /auth/login` and `POST /auth/register`. Endpoints that need authentication are marked 🔒. Endpoints that additionally require a specific role are marked 🔒 admin / 🔒 owner.
- **Pagination.** List endpoints accept `?page=1&limit=20`. Responses include `{ pagination: { page, limit, total, pages } }`.
- **Status codes.** `200` / `201` on success, `400` for validation, `401` missing/bad token, `403` wrong role or ownership, `404` not found, `409` conflict (e.g. duplicate), `429` rate-limited, `500` server error.

---

## Auth — `/api/auth`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/register` | — | Create user account |
| POST | `/login` | — | Exchange email + password for JWT |
| POST | `/refresh` | — | Exchange refresh token for fresh access token |
| POST | `/forgot-password` | — | Request password-reset email |
| POST | `/reset-password/:token` | — | Set new password using reset token |
| GET | `/me` | 🔒 | Current user's profile |
| PUT | `/profile` | 🔒 | Update name, phone, avatar |
| POST | `/logout` | 🔒 | Invalidate current session |

---

## Users — `/api/users`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/profile` | 🔒 | Current user profile (alias of `/auth/me`) |
| GET | `/bookings/stats` | 🔒 | Summary counts — total, upcoming, completed, cancelled |

---

## Venues — `/api/venues`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/` | — | List venues (with filters: `city`, `minPrice`, `maxPrice`, `amenities`, `sort`, `q`, `page`, `limit`) |
| GET | `/:id` | — | Venue detail (currently: venue + courts + reviews) |
| POST | `/` | 🔒 | Create venue |
| PUT | `/:id` | 🔒 | Update venue |
| DELETE | `/:id` | 🔒 | Delete (soft) venue |
| POST | `/:id/photos` | 🔒 | Upload photos (`multipart/form-data`, field name `photos`, max 10) |
| GET | `/:id/courts` | — | Courts for a venue |
| POST | `/:id/courts` | 🔒 | Add court to venue |
| DELETE | `/:id/courts/:courtId` | 🔒 | Remove court |
| POST | `/:id/slots/generate` | 🔒 | Generate slots for a court across a date range |
| GET | `/:id/reviews` | — | Reviews for venue (paginated, with `avgRating`) |

---

## Courts — `/api/courts`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/` | 🔒 owner | Create a standalone court (rare; usually nested under venue) |
| PUT | `/:id` | 🔒 owner | Update court metadata |
| DELETE | `/:id` | 🔒 owner | Remove court |

---

## Slots — `/api/slots`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/court/:courtId?date=YYYY-MM-DD` | — | Slots for a court on a given date |
| GET | `/venue/:venueId?startDate=&endDate=` | — | Slots for a venue across a date range |
| POST | `/generate` | 🔒 owner | Bulk-generate slots (by courtId, startDate, endDate, duration) |
| POST | `/:slotId/lock` | 🔒 | Reserve a slot for 5 minutes during checkout |

---

## Bookings — `/api/bookings`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/` | 🔒 | Create a booking from a locked slot |
| GET | `/?status=&page=&limit=` | 🔒 | Current user's bookings |
| GET | `/:id` | 🔒 | Booking detail |
| POST | `/:id/cancel` | 🔒 | Cancel with reason; triggers refund if applicable |
| POST | `/recurring` | 🔒 | Create recurring bookings (same slot, multiple dates) |

---

## Payments — `/api/payments`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/create-order` | 🔒 | Initiate payment against a booking, returns mock gateway URL |
| POST | `/verify` | 🔒 | Verify signed payload from mock gateway |
| POST | `/webhook` | — | Gateway-side webhook (mock hits this on completion) |
| POST | `/:id/refund` | 🔒 | Issue refund for a completed payment |
| POST | `/split` | 🔒 | Initiate split payment among 2–4 participants |
| GET | `/split/:id` | 🔒 | Status of a split payment |

---

## Reviews — `/api/reviews`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/` | 🔒 | Create review for a venue (requires completed booking) |
| GET | `/venue/:venueId` | — | Reviews for a venue with `avgRating` |
| GET | `/search?q=` | — | Free-text search across review comments |
| POST | `/:id/flag` | 🔒 | Flag a review for moderation |
| PUT | `/:id/moderate` | 🔒 admin | Hide/approve a flagged review |

---

## Wallet — `/api/wallet`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/` | 🔒 | Balance + transaction history |
| POST | `/topup` | 🔒 | Add funds (mock) |

---

## Notifications — `/api/notifications`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/?unread=true` | 🔒 | Current user's notifications |
| PUT | `/:id/read` | 🔒 | Mark one as read |
| PUT | `/read-all` | 🔒 | Mark all read |

---

## Search — `/api/search`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/venues?q=&city=&lat=&lng=&radius=&minPrice=&maxPrice=&amenities=&sort=&page=&limit=` | — | Unified venue search |
| GET | `/similar/:venueId` | — | Venues similar to the given one (city / price / amenity overlap) |

---

## Admin — `/api/admin`

All admin endpoints require 🔒 admin role.

| Method | Path | Purpose |
|---|---|---|
| GET | `/stats` | Platform totals: users, bookings, venues, revenue |
| GET | `/revenue?startDate=&endDate=` | Revenue aggregated by day |
| GET | `/bookings` | Booking aggregates |
| GET | `/users?role=&search=&page=&limit=` | List / search users |
| PUT | `/users/:id` | Update user (role, verification) |
| PUT | `/users/:id/role` | Change user role only |
| GET | `/reviews?flagged=true` | Flagged reviews queue |
| PUT | `/reviews/:id/approve` | Approve a flagged review |
| PUT | `/reviews/:id/hide` | Hide a review |
| GET | `/peak-hours` | Booking hour heatmap |
| GET | `/top-venues` | Top-performing venues by booking count |
| GET | `/audit-logs` | Admin action audit trail |
| GET | `/webhooks` | Webhook delivery log |

---

## Analytics (Owner) — `/api/analytics`

Owner-specific analytics for their own venues. All endpoints require 🔒 owner role (admin also OK).

| Method | Path | Purpose |
|---|---|---|
| GET | `/owner/revenue?venueId=&startDate=&endDate=` | Revenue for owner's venues |
| GET | `/owner/bookings` | Booking counts aggregated |
| GET | `/owner/peak-hours` | Peak booking hours |
| GET | `/owner/occupancy` | Occupancy rate per court/venue |
| GET | `/owner/venues` | Summary list of owner's venues |

---

## Onboarding — `/api/onboarding`

Owner sign-up flow — creates venue + courts + marks user onboarded.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/venue` | 🔒 | Step 1: create venue |
| POST | `/courts` | 🔒 | Step 2: add initial courts |
| POST | `/complete` | 🔒 | Step 3: finalize and mark user onboarded |

---

## Export — `/api/export`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/receipt/:bookingId` | 🔒 | Download booking receipt as PDF |
| POST | `/bulk-upload` | 🔒 owner | CSV bulk-upload for courts/slots |

---

## Mock Services — `/api/mock`

Standalone mock services for local dev (no external accounts needed).

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/payment?orderId=&amount=` | — | Mock payment gateway page (redirects here from checkout) |
| POST | `/payment/process` | — | Mock gateway's "process payment" submit handler |
| GET | `/emails` | — | Inbox of all emails the app has "sent" (stored in MockEmail collection) |

Useful: visit `http://localhost:3000/mock/emails` to see transactional emails — password reset links, booking confirmations, etc. — instead of configuring real SMTP.

---

## Authentication flow

```
┌──────────┐   POST /auth/register       ┌──────────┐
│ Client   │ ─────────────────────────▶  │  Server  │
│          │ ◀──────────────────────────│          │
│          │   { user, accessToken }     │          │
└──────────┘                             └──────────┘
     │
     │ Authorization: Bearer <accessToken>
     ▼
┌──────────┐   GET /api/bookings         ┌──────────┐
│ Client   │ ─────────────────────────▶  │  Server  │  authenticate middleware:
│          │                             │          │   - verify JWT
│          │                             │          │   - attach req.user
│          │ ◀──────────────────────────│          │
│          │   { success, data }         │          │
└──────────┘                             └──────────┘
```

Access tokens are short-lived (default 15m). The client uses `POST /auth/refresh` with a refresh token (set as an httpOnly cookie) to get a new access token without re-logging.

---

## Error responses

Today, errors follow the shape:

```json
{
  "success": false,
  "message": "Human-readable message"
}
```

Common statuses:

| Status | When |
|---|---|
| 400 | Validation failure (missing field, bad format) |
| 401 | Missing/invalid JWT |
| 403 | JWT valid but wrong role or not the owner |
| 404 | Resource not found |
| 409 | Conflict (e.g., duplicate email, slot already booked) |
| 429 | Rate-limited — check `Retry-After` header |
| 500 | Server bug — see logs |

Frontend maps these to toasts/inline errors. See `src/lib/api.ts` for the axios interceptor pattern.
