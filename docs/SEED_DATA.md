# Seed Data

`npm run seed` in `courtsync-backend/` wipes the database and repopulates it with realistic sample data. Run this once after setup, or any time you want to reset to a clean slate.

```bash
cd courtsync-backend
npm run seed
```

The script is idempotent — it clears collections before inserting. You can run it repeatedly without duplicating data.

---

## Login credentials

All seeded accounts use memorable passwords. **For local dev only — never use these in production.**

### Admin

| Email | Password | Role |
|---|---|---|
| `admin@courtsync.com` | `admin123` | admin |

Use for: exercising admin routes, the admin dashboard, review moderation.

### Owners (4 accounts)

| Email | Password | Role |
|---|---|---|
| `owner1@courtsync.com` | `owner123` | owner |
| `owner2@courtsync.com` | `owner123` | owner |
| `owner3@courtsync.com` | `owner123` | owner |
| `owner4@courtsync.com` | `owner123` | owner |

Each owner owns 2–3 venues. Use for: owner dashboards, venue management, owner-side analytics.

### Players (45 accounts)

| Email range | Password | Role |
|---|---|---|
| `player1@courtsync.com` – `player45@courtsync.com` | `player123` | player |

**Player 1** is special — the seed gives them the richest activity:
- 15 bookings across past and future dates
- 5 reviews on different venues
- Split-payment examples
- Wallet balance + transactions
- 12 notifications covering every notification type

Use `player1@courtsync.com` as your default login when exploring player flows.

**Players 2–3** also have boosted activity (10 and 8 bookings respectively). The rest have 0–5 bookings.

---

## What else gets seeded

| Resource | Count | Notes |
|---|---|---|
| Venues | 10 | Across Mumbai, Bangalore, Delhi |
| Courts | 30 | ~3 per venue — one singles, one doubles, one multi-purpose |
| Slots | 500+ | 30 days × operating hours, varied statuses |
| Bookings | 200 | Mix of pending / confirmed / completed / cancelled |
| Payments | 200 | Matched 1:1 with bookings, mix of succeeded/refunded |
| Reviews | 100 | Varied ratings, ~10 flagged for moderation testing |
| Notifications | 50 | Spread across player1, player2, owner1 inboxes |
| Holidays | 10 | Indian calendar — Diwali, Republic Day, etc. — for pricing tests |
| Mock Emails | 50 | Welcome emails, booking confirmations, reset links |
| Wallet Transactions | 10 | Top-ups and booking deductions for player1 |

---

## Cities and venues

The 10 seeded venues live in three cities, with realistic-sounding names and varied amenities:

### Mumbai (3 venues)
Big cluster for testing city filtering + map views in that metro.

### Bangalore (4 venues)
Largest cluster. Use for testing pagination, sort orders, geospatial queries.

### Delhi (3 venues)
Mid-sized cluster.

Each venue has:
- `basePrice` between ₹400–₹1500
- `operatingHours` like `08:00–22:00`
- 3–8 amenities (parking, changing room, showers, cafe, etc.)
- 2–5 photos (URL placeholders from Unsplash)
- A GeoJSON `location` with real coordinates for its city

---

## Court types

Each venue has 3 courts with varied specs:

| Type | Purpose |
|---|---|
| `singles` | Single-player court |
| `doubles` | Doubles court |
| `multi` | Multi-purpose court (convertible) |

Surface types: `synthetic`, `wooden`, `mat`.

---

## Slot statuses

Slots are pre-populated with a mix of statuses to exercise all UI states:

| Status | Meaning |
|---|---|
| `available` | Bookable (majority) |
| `locked` | Someone is in checkout right now |
| `booked` | Has a confirmed booking |
| `maintenance` | Owner marked it unavailable |

The seed also generates some slots in the past (for "completed" booking history) and some future (for "upcoming" bookings).

---

## Notification types

Player 1's inbox has examples of every notification type the app emits, so you can test rendering:

- `booking_confirmed` — booking confirmed
- `booking_cancelled` — cancellation with refund note
- `payment_success` — payment went through
- `reminder` — upcoming-booking reminder
- `split_payment_request` — split-pay invite
- `review_response` — owner responded to your review
- `slot_available` — waitlist slot-available fire
- `system` — platform announcements

---

## Reseeding during development

If the database gets messy (e.g., you broke something and want to start fresh):

```bash
cd courtsync-backend
npm run seed
```

The script:
1. Connects to your MongoDB Atlas cluster (via `MONGODB_URI` in `.env`)
2. Wipes all CourtSync collections (Users, Venues, Courts, Slots, Bookings, Payments, etc.)
3. Inserts fresh seed data
4. Logs a summary of counts + the test credentials

Takes ~15–30 seconds depending on your network to Atlas.

---

## Mock emails — find reset links + confirmations

All "sent" emails land in the MockEmail collection instead of a real mailbox. Browse them two ways:

1. **Frontend:** visit [http://localhost:3000/mock/emails](http://localhost:3000/mock/emails)
2. **API:** `GET http://localhost:5000/api/mock/emails`

Useful for:
- Testing the forgot-password flow — copy the reset token from the email
- Verifying a booking confirmation includes the right details
- Checking what a split-payment invite looks like

The seed pre-populates 50 emails covering all notification types so you can see the template shapes without triggering them yourself.
