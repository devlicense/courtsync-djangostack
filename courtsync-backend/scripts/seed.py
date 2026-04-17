"""CourtSync seed script.

Run with either:
    python -m scripts.seed
    python manage.py seed

Port of `merstack/courtsync-backend/src/seed.js`. Counts match:
  * 50 users (1 admin + 5 owners + 44 players)
  * 10 venues, 30 courts
  * slots for past 7 + future 7 days
  * ~200 bookings + ~200 payments + 5 split payments
  * ~100 reviews, ~66 notifications, ~45 mock emails, 8 holidays
"""

from __future__ import annotations

import math
import os
import random
import secrets
import sys
from datetime import datetime, timedelta


def _bootstrap_django() -> None:
    """Make sure Django is configured before we touch any MongoEngine docs.

    The `python manage.py seed` path already has settings loaded; the
    `python -m scripts.seed` path needs us to bootstrap manually.
    """
    if os.environ.get("DJANGO_SETTINGS_MODULE"):
        return

    # Add repo root to sys.path so `courtsync` and `apps` are importable.
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(here)
    sys.path.insert(0, root)

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "courtsync.settings")
    import django
    django.setup()


_bootstrap_django()


from apps.bookings.models import Booking  # noqa: E402
from apps.courts.models import Court  # noqa: E402
from apps.mock.models import Holiday, MockEmail  # noqa: E402
from apps.notifications.models import Notification  # noqa: E402
from apps.payments.models import (  # noqa: E402
    Payment,
    SplitParticipant,
    SplitPayment,
)
from apps.reviews.models import Review  # noqa: E402
from apps.slots.models import Slot  # noqa: E402
from apps.users.models import User  # noqa: E402
from apps.venues.models import Address, OperatingHours, Venue  # noqa: E402


# ─── Fixture data ─────────────────────────────────────────

CITIES = [
    {"city": "Mumbai", "state": "Maharashtra", "coords": [72.8777, 19.0760]},
    {"city": "Bangalore", "state": "Karnataka", "coords": [77.5946, 12.9716]},
    {"city": "Delhi", "state": "Delhi", "coords": [77.1025, 28.7041]},
]

VENUE_NAMES = [
    "Shuttle Zone", "SmashPoint Arena", "NetPlay Sports", "CourtKings Hub",
    "Feather & Racket Club", "Ace Badminton Center", "Rally Point",
    "DriveShuttle Sports", "TopSpin Arena", "BirdieNest Courts",
]

AMENITIES = [
    "parking", "washroom", "cafeteria", "wifi", "water", "first_aid",
    "coaching", "equipment_rental", "changing_room", "locker",
    "lighting", "air_conditioning",
]

FIRST_NAMES = [
    "Arjun", "Priya", "Rahul", "Sneha", "Vikram", "Anjali", "Rohan", "Meera",
    "Karan", "Divya", "Aditya", "Neha", "Siddharth", "Pooja", "Varun",
    "Shreya", "Nikhil", "Riya", "Akash", "Ishita", "Gaurav", "Kavya",
    "Mohit", "Tanvi", "Harsh", "Ananya", "Jay", "Simran", "Dev", "Nisha",
    "Raj", "Komal", "Aman", "Sakshi", "Kunal", "Megha", "Sahil", "Tanya",
    "Vivek", "Bhavna", "Omar", "Fatima", "Kabir", "Zara", "Rishi", "Aisha",
    "Manav", "Kiara", "Yash", "Diya",
]

LAST_NAMES = [
    "Sharma", "Patel", "Kumar", "Singh", "Reddy", "Gupta", "Nair", "Joshi",
    "Verma", "Iyer", "Das", "Bhat", "Rao", "Mehta", "Chatterjee", "Pillai",
    "Malhotra", "Banerjee", "Desai", "Mukherjee",
]

REVIEW_COMMENTS = [
    "Great courts and facilities! Will definitely come back.",
    "Clean and well-maintained. Staff was friendly.",
    "Good lighting for evening games. Parking could be better.",
    "Excellent synthetic courts. Perfect for serious players.",
    "Affordable prices for the quality offered.",
    "The cafeteria has great snacks. Courts are top-notch.",
    "Been playing here for months. Consistently good experience.",
    "Air conditioning makes a huge difference. Love it!",
    "Could use better equipment rental options.",
    "Best badminton venue in the city. Highly recommend!",
    "Washrooms need improvement but courts are fantastic.",
    "Coaching facility is a great addition.",
    "Weekday mornings are the best time to play here.",
    "Surface quality is excellent. No complaints.",
    "Friendly community of players. Good vibes overall.",
    "Location is convenient. Easy to reach by metro.",
    "Booking process was smooth. No hiccups at all.",
    "Courts were a bit crowded on weekends but manageable.",
    "Love the new equipment rental service they added!",
    "Would give 6 stars if I could. Absolutely brilliant.",
]

VENUE_DESCRIPTIONS = [
    "Premium badminton facility with state-of-the-art courts and professional-grade surfaces. Perfect for both casual rallies and competitive matches.",
    "Modern indoor courts with excellent lighting and climate control. We pride ourselves on maintaining the highest quality playing surfaces.",
    "A haven for badminton enthusiasts. Multiple court types, a well-stocked pro shop, and a cozy cafeteria.",
    "Where passion meets play. Our courts are designed to international standards with shock-absorbing surfaces.",
    "The city's premier badminton destination. Three different court surfaces let you train for any condition.",
]

VENUE_PHOTO_SETS = [
    [
        "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&h=500&fit=crop",
        "https://images.unsplash.com/photo-1613918431703-aa50889e3be6?w=800&h=500&fit=crop",
        "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&h=500&fit=crop",
        "https://images.unsplash.com/photo-1521537634581-0dced2fee2ef?w=800&h=500&fit=crop",
    ],
    [
        "https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?w=800&h=500&fit=crop",
        "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&h=500&fit=crop",
        "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=800&h=500&fit=crop",
    ],
    [
        "https://images.unsplash.com/photo-1613918431703-aa50889e3be6?w=800&h=500&fit=crop",
        "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&h=500&fit=crop",
        "https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?w=800&h=500&fit=crop",
        "https://images.unsplash.com/photo-1521537634581-0dced2fee2ef?w=800&h=500&fit=crop",
    ],
]


# ─── Helpers ──────────────────────────────────────────────

def pick(lst):
    return random.choice(lst)


def rand(lo: int, hi: int) -> int:
    return random.randint(lo, hi)


def date_str(offset_days: int) -> str:
    return (datetime.utcnow().date() + timedelta(days=offset_days)).isoformat()


def random_amenities() -> list[str]:
    n = rand(5, 9)
    pool = list(AMENITIES)
    random.shuffle(pool)
    return pool[:n]


# ─── The actual seeder ────────────────────────────────────

def seed() -> None:
    print("Connected to MongoDB for seeding...")

    # Clear everything.
    for Model in (
        User, Venue, Court, Slot, Booking, Payment, SplitPayment,
        Review, Notification, MockEmail, Holiday,
    ):
        Model.drop_collection()
    print("Cleared all collections")

    # ─── Users ─────────────────────────────────────────────
    users: list[User] = []

    # 1 admin
    admin = User(
        name="Admin User",
        email="admin@courtsync.com",
        password="admin123",  # BUG: BE-01 — plaintext
        role="admin",
        isVerified=True,
        phone="+91-9000000001",
        avatar="https://api.dicebear.com/7.x/initials/svg?seed=AU&backgroundColor=6366f1",
    )
    admin.save()
    users.append(admin)

    # 5 owners
    for i in range(5):
        name = f"{FIRST_NAMES[i]} {LAST_NAMES[i]}"
        u = User(
            name=name,
            email=f"owner{i + 1}@courtsync.com",
            password="owner123",
            role="owner",
            isVerified=True,
            onboardingComplete=True,
            phone=f"+91-90000000{10 + i}",
            avatar=f"https://api.dicebear.com/7.x/initials/svg?seed={name}&backgroundColor=8b5cf6",
        )
        u.save()
        users.append(u)

    # 44 players
    for i in range(5, 49):
        name = f"{FIRST_NAMES[i % len(FIRST_NAMES)]} {pick(LAST_NAMES)}"
        u = User(
            name=name,
            email=f"player{i - 4}@courtsync.com",
            password="player123",
            role="player",
            isVerified=i < 42,
            phone=f"+91-9{rand(100000000, 999999999)}",
            avatar=f"https://api.dicebear.com/7.x/initials/svg?seed={name}&backgroundColor=3b82f6",
        )
        u.save()
        users.append(u)
    print(f"Created {len(users)} users (1 admin, 5 owners, 44 players)")

    owners = users[1:6]
    players = users[6:]
    player1, player2, player3 = players[0], players[1], players[2]

    # ─── Venues ────────────────────────────────────────────
    venues: list[Venue] = []
    streets = [
        "MG Road", "Park Street", "Brigade Road", "Linking Road", "FC Road",
        "Station Road", "Ring Road", "Lake View Road", "Sector 15",
        "Koramangala 4th Block",
    ]
    base_prices = [300, 400, 500, 600, 500, 350, 450, 700, 550, 800]

    for i in range(10):
        city_info = CITIES[i % len(CITIES)]
        owner = owners[i % 5]

        venue = Venue(
            name=VENUE_NAMES[i],
            description=VENUE_DESCRIPTIONS[i % len(VENUE_DESCRIPTIONS)],
            owner=owner.id,
            address=Address(
                street=f"{rand(1, 500)} {streets[i]}",
                city=city_info["city"],
                state=city_info["state"],
                zipCode=str(rand(100000, 999999)),
            ),
            location={
                "type": "Point",
                "coordinates": [
                    city_info["coords"][0] + (random.random() - 0.5) * 0.08,
                    city_info["coords"][1] + (random.random() - 0.5) * 0.08,
                ],
            },
            phone=f"+91-{rand(7000000000, 9999999999)}",
            email=f"info@{VENUE_NAMES[i].lower().replace(' ', '').replace('&', 'and')}.com",
            photos=VENUE_PHOTO_SETS[i % len(VENUE_PHOTO_SETS)],
            amenities=random_amenities(),
            operatingHours=OperatingHours(open="06:00", close="22:00"),
            basePrice=base_prices[i],
            isActive=True,
            avgRating=round(3.5 + random.random() * 1.4, 1),
            totalReviews=rand(10, 40),
            totalBookings=rand(50, 300),
        )
        venue.save()
        venues.append(venue)
    print(f"Created {len(venues)} venues")

    # ─── Courts ────────────────────────────────────────────
    courts: list[Court] = []
    court_cfgs = [
        {"name": "Court A", "type": "doubles", "surface": "synthetic"},
        {"name": "Court B", "type": "singles", "surface": "wooden"},
        {"name": "Court C", "type": "multi", "surface": "mat"},
    ]
    for venue in venues:
        for cfg in court_cfgs:
            c = Court(venue=venue.id, isActive=True, **cfg)
            c.save()
            courts.append(c)
    print(f"Created {len(courts)} courts")

    # ─── Slots ─────────────────────────────────────────────
    slot_docs: list[Slot] = []
    for court in courts:
        venue = next(v for v in venues if v.id == court.venue)
        for day in range(-7, 8):
            d = date_str(day)
            for hour in range(6, 22):
                start = f"{hour:02d}:00"
                end = f"{hour + 1:02d}:00"

                if day < 0:
                    status = "booked" if random.random() < 0.4 else "available"
                elif day == 0:
                    status = "booked" if random.random() < 0.3 else "available"
                else:
                    status = "booked" if random.random() < 0.25 else "available"

                s = Slot(
                    court=court.id,
                    venue=venue.id,
                    date=d,
                    startTime=start,
                    endTime=end,
                    price=venue.basePrice,
                    basePrice=venue.basePrice,
                    status=status,
                )
                s.save()
                slot_docs.append(s)
    print(f"Created {len(slot_docs)} slots (past + future)")

    # ─── Bookings ──────────────────────────────────────────
    booked_slots = [s for s in slot_docs if s.status == "booked"]
    bookings: list[Booking] = []
    slot_idx = 0

    def make_booking(user: User, slot: Slot, status: str | None = None) -> Booking:
        is_past = datetime.fromisoformat(slot.date).date() < datetime.utcnow().date()
        final_status = status or (
            pick(["completed", "completed", "cancelled"]) if is_past
            else pick(["confirmed", "confirmed", "pending"])
        )
        refund_amount = slot.price if final_status == "cancelled" else 0
        b = Booking(
            user=user.id,
            venue=slot.venue,
            court=slot.court,
            slot=slot.id,
            status=final_status,
            totalAmount=slot.price,
            paymentStatus="refunded" if final_status == "cancelled" else "paid",
            bookingDate=slot.date,
            startTime=slot.startTime,
            endTime=slot.endTime,
            refundAmount=refund_amount,
            refundPercentage=100 if final_status == "cancelled" else 0,
        )
        b.save()
        bookings.append(b)
        return b

    player1_statuses = [
        "confirmed", "confirmed", "completed", "completed", "completed",
        "pending", "cancelled",
    ]
    for i in range(15):
        if slot_idx >= len(booked_slots):
            break
        make_booking(player1, booked_slots[slot_idx], player1_statuses[i % len(player1_statuses)])
        slot_idx += 1

    for _ in range(10):
        if slot_idx >= len(booked_slots):
            break
        make_booking(player2, booked_slots[slot_idx])
        slot_idx += 1

    for _ in range(8):
        if slot_idx >= len(booked_slots):
            break
        make_booking(player3, booked_slots[slot_idx])
        slot_idx += 1

    while slot_idx < min(len(booked_slots), 300):
        make_booking(pick(players), booked_slots[slot_idx])
        slot_idx += 1
    print(f"Created {len(bookings)} bookings (player1 has 15, player2 has 10, player3 has 8)")

    # ─── Payments ──────────────────────────────────────────
    payments: list[Payment] = []
    for b in bookings:
        p = Payment(
            booking=b.id,
            user=b.user,
            amount=b.totalAmount,
            status="refunded" if b.paymentStatus == "refunded" else "completed",
            method=pick(["card", "upi", "wallet", "net_banking"]),
            gatewayOrderId=f"order_{secrets.token_hex(8)}",
            gatewayPaymentId=f"pay_{secrets.token_hex(8)}",
            gatewaySignature=f"sig_{secrets.token_hex(8)}",
        )
        p.save()
        payments.append(p)
    print(f"Created {len(payments)} payments")

    # ─── Split payments ────────────────────────────────────
    confirmed = [b for b in bookings if b.status == "confirmed"]
    split_payments: list[SplitPayment] = []
    for i in range(min(5, len(confirmed))):
        booking = confirmed[i]
        initiator = User.objects(id=booking.user).first()
        friends = [player2, player3][: rand(1, 2)]
        split_count = len(friends) + 1
        per_person = math.ceil(booking.totalAmount / split_count)

        sp = SplitPayment(
            booking=booking.id,
            initiator=initiator.id,
            totalAmount=booking.totalAmount,
            splitCount=split_count,
            perPersonAmount=per_person,
            participants=[
                SplitParticipant(
                    user=f.id,
                    email=f.email,
                    status="paid" if idx == 0 else pick(["pending", "paid"]),
                    paidAt=datetime.utcnow() if idx == 0 else None,
                )
                for idx, f in enumerate(friends)
            ],
            status="partially_paid",
            expiresAt=datetime.utcnow() + timedelta(minutes=30),
        )
        sp.save()
        split_payments.append(sp)
    print(f"Created {len(split_payments)} split payments")

    # ─── Reviews ───────────────────────────────────────────
    reviews: list[Review] = []
    for i in range(5):
        venue = venues[i]
        r = Review(
            user=player1.id,
            venue=venue.id,
            rating=rand(3, 5),
            comment=REVIEW_COMMENTS[i],
            isVisible=True,
            isFlagged=False,
        )
        r.save()
        reviews.append(r)

    for i in range(95):
        venue = venues[i % len(venues)]
        player = pick(players)
        flagged = random.random() > 0.92
        r = Review(
            user=player.id,
            venue=venue.id,
            rating=rand(2, 5),
            comment=pick(REVIEW_COMMENTS),
            isVisible=random.random() > 0.05,
            isFlagged=flagged,
            flaggedBy=pick(players).id if flagged else None,
            flagReason="Inappropriate language" if flagged else "",
        )
        r.save()
        reviews.append(r)
    print(f"Created {len(reviews)} reviews (player1 has 5)")

    # ─── Notifications ─────────────────────────────────────
    notifs: list[Notification] = []

    player1_notifs = [
        ("booking_confirmed", "Booking Confirmed",
         f"Your booking at {venues[0].name} for {date_str(1)} at 18:00 has been confirmed.", False),
        ("payment_success", "Payment Successful",
         f"Payment of ₹{venues[0].basePrice} completed successfully via UPI.", False),
        ("reminder", "Upcoming Booking Tomorrow",
         f"Reminder: You have a booking at {venues[1].name} tomorrow at 10:00.", False),
        ("booking_cancelled", "Booking Cancelled",
         f"Your booking at {venues[2].name} has been cancelled. Refund of ₹{venues[2].basePrice} will be processed.", True),
        ("split_payment_request", "Split Payment Invite",
         f"{player2.name} invited you to split a booking at {venues[3].name}.", False),
        ("review_response", "Review Appreciated",
         f"The owner of {venues[0].name} thanked you for your review.", True),
        ("system", "New Venues Added",
         "Check out 3 new venues added in your city this week.", True),
        ("booking_confirmed", "Recurring Booking Set",
         f"Your weekly booking at {venues[4].name} every Saturday at 17:00 is confirmed.", True),
        ("payment_success", "Wallet Topped Up",
         "Your wallet has been topped up with ₹1000.", False),
        ("slot_available", "Slot Now Available!",
         f"A slot at {venues[0].name} on {date_str(2)} at 19:00 is now available.", False),
        ("reminder", "Rate Your Experience",
         f"How was your session at {venues[1].name}? Leave a review.", True),
        ("system", "Welcome to CourtSync!",
         "Thanks for joining CourtSync!", True),
    ]
    for typ, title, msg, read in player1_notifs:
        n = Notification(
            user=player1.id, type=typ, title=title, message=msg, isRead=read, metadata={}
        )
        n.save()
        notifs.append(n)

    owner1 = owners[0]
    owner1_notifs = [
        ("booking_confirmed", "New Booking!",
         f"{player1.name} booked Court A at {venues[0].name} for {date_str(1)} at 18:00.", False),
        ("booking_confirmed", "New Booking!",
         f"{player2.name} booked Court B at {venues[0].name} for {date_str(2)} at 10:00.", False),
        ("payment_success", "Payment Received",
         f"₹{venues[0].basePrice} received for booking at {venues[0].name}.", True),
        ("review_response", "New Review",
         f"{player1.name} left a 5-star review on {venues[0].name}.", False),
        ("booking_cancelled", "Booking Cancelled",
         f"{player3.name} cancelled their booking at {venues[0].name}.", True),
        ("system", "Weekly Report",
         f"Your venue {venues[0].name} had 23 bookings this week.", True),
        ("system", "Payout Processed",
         "₹15,400 has been transferred to your bank account.", True),
        ("reminder", "Maintenance Due",
         f"Court C at {venues[0].name} is due for surface maintenance.", False),
    ]
    for typ, title, msg, read in owner1_notifs:
        n = Notification(
            user=owner1.id, type=typ, title=title, message=msg, isRead=read, metadata={}
        )
        n.save()
        notifs.append(n)

    admin_notifs = [
        ("system", "Daily Report",
         "Yesterday: 47 bookings, 3 cancellations, ₹21,500 revenue.", False),
        ("system", "Flagged Review",
         f"A review on {venues[3].name} has been flagged.", False),
        ("system", "New Venue Registered",
         f"{owners[2].name} registered a new venue '{venues[4].name}' in Bangalore.", True),
        ("system", "High Traffic Alert",
         "Weekend booking volume is 40% above normal.", True),
        ("system", "User Complaint",
         f"Player {player3.name} reported a payment issue. Ticket #1042.", False),
        ("system", "Platform Update",
         "CourtSync v1.2.0 deployed successfully.", True),
    ]
    for typ, title, msg, read in admin_notifs:
        n = Notification(
            user=admin.id, type=typ, title=title, message=msg, isRead=read, metadata={}
        )
        n.save()
        notifs.append(n)

    for _ in range(40):
        player = pick(players[3:])
        typ = pick(["booking_confirmed", "payment_success", "reminder", "system"])
        title = {
            "booking_confirmed": "Booking Confirmed",
            "payment_success": "Payment Successful",
            "reminder": "Upcoming Booking",
            "system": "Welcome!",
        }[typ]
        n = Notification(
            user=player.id,
            type=typ,
            title=title,
            message=f"Hi {player.name}, {typ.replace('_', ' ')} notification.",
            isRead=random.random() > 0.4,
            metadata={},
        )
        n.save()
        notifs.append(n)
    print(f"Created {len(notifs)} notifications (player1: 12, owner1: 8, admin: 6)")

    # ─── Mock emails ───────────────────────────────────────
    emails: list[MockEmail] = []
    for u in [admin, *owners, player1, player2, player3]:
        e = MockEmail(
            to=u.email,
            subject="Welcome to CourtSync!",
            body=(
                f"Hi {u.name},\n\nWelcome to CourtSync!\n\n"
                "Explore venues near you, book your favorite courts, and "
                "start playing today.\n\n— The CourtSync Team"
            ),
            type="welcome",
        )
        e.save()
        emails.append(e)

    for i in range(5):
        if i >= len(bookings):
            break
        booking = bookings[i]
        venue = next((v for v in venues if v.id == booking.venue), None)
        e = MockEmail(
            to=player1.email,
            subject=f"Booking Confirmed — {venue.name if venue else 'Venue'}",
            body=(
                f"Hi {player1.name},\n\nYour booking has been confirmed!\n\n"
                f"Venue: {venue.name if venue else 'N/A'}\n"
                f"Date: {booking.bookingDate}\n"
                f"Time: {booking.startTime} - {booking.endTime}\n"
                f"Amount: ₹{booking.totalAmount}\n\n— CourtSync"
            ),
            type="booking_confirmation",
            metadata={"bookingId": str(booking.id)},
        )
        e.save()
        emails.append(e)

    for i in range(3):
        if i >= len(payments):
            break
        p = payments[i]
        e = MockEmail(
            to=player1.email,
            subject=f"Payment Receipt — ₹{p.amount}",
            body=(
                f"Hi {player1.name},\n\nPayment confirmation:\n"
                f"Amount: ₹{p.amount}\n"
                f"Order ID: {p.gatewayOrderId}\n"
                f"Status: Completed\n\n— CourtSync"
            ),
            type="payment_receipt",
            metadata={"paymentId": str(p.id)},
        )
        e.save()
        emails.append(e)

    for _ in range(30):
        u = pick(players)
        typ = pick(["welcome", "booking_confirmation", "payment_receipt", "reminder"])
        subject = {
            "welcome": "Welcome to CourtSync!",
            "booking_confirmation": "Booking Confirmed",
            "payment_receipt": "Payment Receipt",
            "reminder": "Booking Reminder",
        }[typ]
        e = MockEmail(
            to=u.email,
            subject=subject,
            body=f"Hi {u.name},\n\nThis is a {typ.replace('_', ' ')} email.\n\n— CourtSync",
            type=typ,
        )
        e.save()
        emails.append(e)
    print(f"Created {len(emails)} mock emails")

    # ─── Holidays ──────────────────────────────────────────
    year = datetime.utcnow().year
    holidays_data = [
        ("Republic Day", f"{year}-01-26", 2.5),
        ("Holi", f"{year}-03-14", 2.5),
        ("Good Friday", f"{year}-04-18", 2.0),
        ("Independence Day", f"{year}-08-15", 2.5),
        ("Gandhi Jayanti", f"{year}-10-02", 2.0),
        ("Dussehra", f"{year}-10-12", 2.5),
        ("Diwali", f"{year}-10-31", 2.5),
        ("Christmas", f"{year}-12-25", 2.5),
    ]
    for name, d, mult in holidays_data:
        Holiday(name=name, date=d, multiplier=mult).save()
    print(f"Created {len(holidays_data)} holidays ({year})")

    # ─── Summary ───────────────────────────────────────────
    print("\n" + "=" * 50)
    print("  SEED COMPLETE — ALL MODELS POPULATED")
    print("=" * 50)
    print(f"  Users:          {len(users)}")
    print(f"  Venues:         {len(venues)}")
    print(f"  Courts:         {len(courts)}")
    print(f"  Slots:          {len(slot_docs)}")
    print(f"  Bookings:       {len(bookings)}")
    print(f"  Payments:       {len(payments)}")
    print(f"  Split Payments: {len(split_payments)}")
    print(f"  Reviews:        {len(reviews)}")
    print(f"  Notifications:  {len(notifs)}")
    print(f"  Mock Emails:    {len(emails)}")
    print(f"  Holidays:       {len(holidays_data)}")
    print()
    print("  Login credentials:")
    print("    Admin:  admin@courtsync.com   / admin123")
    print("    Owner:  owner1@courtsync.com  / owner123")
    print("    Player: player1@courtsync.com / player123")
    print("=" * 50 + "\n")


if __name__ == "__main__":
    seed()
