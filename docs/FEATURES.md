# Features

CourtSync is a marketplace that connects badminton players with venue owners. Three user roles share the platform, each with their own flows.

---

## The three roles

### 🏸 Player

The person looking for a court to play on.

- Browse venues with filters (city, price, amenities, rating)
- See a map view of venues around them
- Pick a venue, scroll through photos, read reviews
- Select a date, pick a court and a slot, book it
- Pay via the mock gateway (card / UPI / wallet)
- Get a booking confirmation with QR code receipt
- Cancel with tiered refund (>24h: 100%, 12–24h: 50%, <12h: 0%)
- Leave a review after a completed booking
- Maintain a wallet balance for quick bookings
- Split a booking cost with friends (2–4 people)
- Receive notifications (booking confirmed, reminder, waitlist opened, etc.)

### 🏢 Venue owner

Runs one or more venues.

- Onboarding flow — create venue, add courts, go live
- Manage venue profile (name, address, photos, amenities, base price, operating hours)
- Manage courts under each venue (name, type, surface, hourly rate)
- Generate availability slots in bulk (date range + operating hours + duration)
- View booking pipeline and cancellations
- Owner dashboard with:
  - Daily/weekly/monthly revenue
  - Booking counts & trends
  - Peak-hour heatmap
  - Court-level occupancy rate
  - Top-performing venues
- Moderate reviews on their venues (flag → admin reviews)

### 👮 Admin

Platform operator.

- Dashboard with platform-wide stats (users, bookings, revenue, venues)
- User management — list, search, change roles, verify accounts
- Review moderation queue — approve / hide flagged reviews
- Audit log of sensitive admin actions
- Webhook delivery log (payment gateway events)
- Peak-hours / top-venues analytics across the platform

---

## Core user flows

### 1. Player signup → first booking

```
Landing → Sign up → Email confirmation (via MockEmail) →
Browse venues → Filter (Bangalore, ₹500-1500, Parking) →
Venue detail → Photos + reviews + map → Pick date →
Pick court + slot → Checkout (5-min lock) →
Mock payment gateway → Return to app → Booking confirmed →
Receipt with QR code → Notification: "See you Saturday at 6 PM"
```

Key moments:

- **Slot lock (5 min)** — once the player clicks a slot, it's locked so no one else can book it while they pay. Lock expires if they abandon. See `slot.routes.js`.
- **Checkout countdown** — the UI shows a live timer matching the server's lock expiry
- **Payment verification** — HMAC-signed payload from the mock gateway, verified server-side

### 2. Owner onboarding

```
Sign up as owner → Onboarding wizard →
Step 1: Venue details (name, address, amenities, photos) →
Step 2: Add courts (1-10 courts, names, types, surfaces) →
Step 3: Set hours & generate slots →
"Your venue is live!" → Redirect to owner dashboard
```

### 3. Cancellation + refund

```
My bookings → Upcoming → Cancel → Reason prompt →
Server calculates refund tier based on hours-until-booking →
Slot released → Waitlist notified →
Refund initiated → Notification: "Refund of ₹X processing"
```

Refund tiers:
- More than 24 h out → 100%
- 12 – 24 h out → 50%
- Less than 12 h → 0%

### 4. Split payment

```
Player A picks a slot → Chooses "Split with friends" →
Enters 2–3 participant emails → Each gets an email with payment link →
Participants pay their share → Once all paid, booking is confirmed →
If anyone fails to pay within 15 min, all paid participants refunded →
Booking slot released
```

### 5. Waitlist (BE-19 — in flight)

```
Player finds a slot is fully booked → Joins waitlist →
Someone else cancels → Top of waitlist gets notification +
email with 15-min claim window → If claims: booking proceeds →
If times out: next person in queue notified
```

---

## Key system features

### Dynamic pricing

Slot prices adjust based on demand:

- **Base rate** (weekday, off-peak) — baseline from venue config
- **Peak hours** (5–9 PM weekdays) — 1.5× base
- **Weekends** — 1.5× base
- **Peak + weekend** — 2× base
- **Holidays** — 2.5× base (or venue-specific multiplier)

Holiday logic wins over the other modifiers. Enforced when slots are generated (`src/utils/pricing.js`).

### Mock payment gateway

All payment flows go through an in-app mock at `/api/mock/payment`. No real payment processor. The mock:

- Shows a simulated payment page
- Randomly approves/fails based on a test flag
- Sends an HMAC-signed webhook back to the app
- Supports success, failure, pending, and timeout simulation

Great for end-to-end testing without any external service.

### Mock email inbox

Every email the app would send is stored in the `MockEmail` collection — no SMTP needed. Visit `/mock/emails` in the frontend to browse them. Useful for:

- Testing password reset flows
- Verifying transactional emails fire at the right times
- Debugging notification content

### Real-time slot updates (FS-10 — in flight)

When someone locks or books a slot, other users viewing the same venue see it update within 1–2 seconds via Server-Sent Events (SSE). No more "available" → 409 surprise.

### Notifications

Three-pronged delivery (once FS-04 lands):

1. **In-app** — notification bell in navbar, always shows unread count
2. **Email** — via MockEmail
3. **Push** — (planned, FS-22) Web Push API + service worker

Each user can toggle per-category preferences (booking updates / payment receipts / promotions / waitlist).

---

## User-facing pages

### Public

- `/` — Landing
- `/venues` — Browse all venues
- `/venues/:id` — Venue detail + booking
- `/search` — Unified search with filters + map view

### Auth

- `/login`
- `/signup`
- `/forgot-password`
- `/reset-password/:token`

### Player

- `/dashboard` — Personalized home
- `/bookings` — Upcoming / past bookings
- `/bookings/:id` — Booking detail with receipt
- `/checkout/:slotId` — Payment flow
- `/checkout/:slotId/split` — Split-payment variant
- `/checkout/:slotId/recurring` — Recurring bookings
- `/profile` — Edit profile
- `/wallet` — Balance + top-up
- `/notifications` — All notifications

### Owner

- `/owner/onboarding` — First-time setup wizard
- `/owner/dashboard` — Analytics + summary
- `/owner/venues/:id/manage` — Edit venue, courts, photos
- `/owner/venues/:id/reviews` — Review moderation for this venue

### Admin

- `/admin/dashboard` — Platform stats
- `/admin/users` — User management
- `/admin/reviews` — Flagged reviews queue
- `/admin/audit-logs` — Admin action audit trail
- `/admin/webhooks` — Payment webhook delivery log

### Mock services

- `/mock/payment` — Payment gateway simulator
- `/mock/emails` — Email inbox

---

## What's intentionally out of scope

So you don't build things that aren't needed:

- No real payment integration (Razorpay, Stripe, etc.) — mock only
- No real email sending (SendGrid, SES) — `/mock/emails` only
- No SMS notifications
- No calendar integration (Google Calendar sync etc.)
- No multi-language support (English only for now)
- No mobile app — responsive web only
- No file storage service — photos stored as base64 data URIs in Mongo after FS-04

If a ticket asks you to add something from this list, push back — it's out of scope.
