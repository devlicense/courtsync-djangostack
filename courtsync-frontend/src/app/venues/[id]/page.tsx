'use client';

import { useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  Star,
  MapPin,
  Clock,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Users,
  Loader2,
  Send,
  ArrowLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useVenue, useCourtSlots } from '@/hooks/use-venues';
import { useVenueStore } from '@/stores/venue-store';
import { useCheckoutStore } from '@/stores/checkout-store';
import type { Venue, Court, Slot, Review } from '@/types';

// ============================================
// Venue Detail Page
// ============================================

export default function VenueDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { data: venue, isLoading, error } = useVenue(id);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-accent animate-spin mb-4" />
        <p className="text-text-muted">Loading venue details...</p>
      </div>
    );
  }

  if (error || !venue) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <p className="text-red-400 mb-4">Failed to load venue.</p>
        <Link
          href="/venues"
          className="inline-flex items-center gap-2 text-accent hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Venues
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen animate-fade-in">
      {/* Back nav */}
      <div className="bg-bg-secondary border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link
            href="/venues"
            className="inline-flex items-center gap-2 text-text-secondary hover:text-accent transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Venues
          </Link>
        </div>
      </div>

      {/* Photo Gallery */}
      <PhotoGallery photos={venue.photos} name={venue.name} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Header Info */}
            <div>
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-text-primary mb-2">
                    {venue.name}
                  </h1>
                  <div className="flex items-center gap-2 text-text-secondary">
                    <MapPin className="w-4 h-4 text-accent" />
                    <span className="text-sm">
                      {venue.address?.street}, {venue.address?.city},{' '}
                      {venue.address?.state} {venue.address?.zipCode}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent-muted">
                  <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                  <span className="text-lg font-bold text-text-primary">
                    {venue.avgRating?.toFixed(1) || 'N/A'}
                  </span>
                  <span className="text-text-muted text-sm">
                    ({venue.totalReviews} reviews)
                  </span>
                </div>
              </div>

              {/* Description */}
              {venue.description && (
                <p className="mt-4 text-text-secondary leading-relaxed">
                  {venue.description}
                </p>
              )}

              {/* Amenities */}
              {venue.amenities && venue.amenities.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {venue.amenities.map((amenity: string) => (
                    <span
                      key={amenity}
                      className="px-3 py-1 rounded-full bg-accent-muted text-accent text-sm font-medium"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Court List + Slot Picker */}
            <CourtSection venue={venue} />

            {/* Map */}
            <VenueMap venue={venue} />

            {/* Reviews */}
            <ReviewsSection venue={venue} />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Info Card */}
            <div className="glass-card p-6 sticky top-24 space-y-5">
              <h3 className="font-semibold text-text-primary text-lg">
                Venue Info
              </h3>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent-muted flex items-center justify-center">
                    <Clock className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-text-muted">Operating Hours</p>
                    <p className="text-text-primary font-medium">
                      {venue.operatingHours?.open} - {venue.operatingHours?.close}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent-muted flex items-center justify-center">
                    <Phone className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-text-muted">Phone</p>
                    <p className="text-text-primary font-medium">{venue.phone}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent-muted flex items-center justify-center">
                    <Mail className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-text-muted">Email</p>
                    <p className="text-text-primary font-medium text-sm break-all">
                      {venue.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent-muted flex items-center justify-center">
                    <Users className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-text-muted">Total Bookings</p>
                    <p className="text-text-primary font-medium">
                      {venue.totalBookings}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-text-primary">
                    ₹{venue.basePrice}
                  </span>
                  <span className="text-text-muted text-sm">/hour base price</span>
                </div>
              </div>

              {venue.isUnderMaintenance && (
                <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-sm">
                  This venue is currently under maintenance.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// Photo Gallery
// ============================================

function PhotoGallery({ photos, name }: { photos: string[]; name: string }) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!photos || photos.length === 0) {
    return (
      <div className="w-full h-64 bg-bg-tertiary flex items-center justify-center">
        <MapPin className="w-12 h-12 text-text-muted" />
      </div>
    );
  }

  return (
    <div className="relative bg-bg-tertiary">
      {/* Main Image */}
      <div className="relative w-full h-64 sm:h-80 md:h-96">
        <Image
          src={photos[activeIndex]}
          alt={`${name} photo ${activeIndex + 1}`}
          fill
          className="object-cover"
          sizes="100vw"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg-primary/60 to-transparent" />

        {photos.length > 1 && (
          <>
            <button
              onClick={() => setActiveIndex((i) => (i === 0 ? photos.length - 1 : i - 1))}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveIndex((i) => (i === photos.length - 1 ? 0 : i + 1))}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail strip (horizontal scroll) */}
      {photos.length > 1 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {photos.map((photo, idx) => (
              <button
                key={idx}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all',
                  idx === activeIndex
                    ? 'border-accent ring-1 ring-accent'
                    : 'border-transparent opacity-60 hover:opacity-100'
                )}
              >
                <Image src={photo} alt="" fill className="object-cover" sizes="80px" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// Court Section with Slot Picker
// ============================================

function CourtSection({ venue }: { venue: Venue }) {
  const { selectedDate, setSelectedDate } = useVenueStore();
  const [selectedCourt, setSelectedCourt] = useState<string | null>(null);

  const courts: Court[] = useMemo(
    () => (venue as unknown as { courts?: Court[] }).courts || [],
    [venue]
  );

  const activeCourt = selectedCourt || courts[0]?._id;

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <h2 className="text-xl font-bold text-text-primary">Courts & Availability</h2>

        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-accent" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-bg-tertiary border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
          />
        </div>
      </div>

      {/* Court Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {courts.map((court) => (
          <button
            key={court._id}
            onClick={() => setSelectedCourt(court._id)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all',
              activeCourt === court._id
                ? 'bg-accent text-white'
                : 'bg-bg-tertiary text-text-secondary hover:text-text-primary hover:bg-bg-tertiary/80'
            )}
          >
            {court.name}
            <span className="ml-2 text-xs opacity-70">
              {court.type} / {court.surface}
            </span>
          </button>
        ))}
      </div>

      {/* Slot Picker */}
      <SlotPicker
        courtId={activeCourt}
        date={selectedDate}
        venue={venue}
        court={courts.find((c) => c._id === activeCourt) || null}
      />
    </div>
  );
}

// ============================================
// Slot Picker
// ============================================

function SlotPicker({ courtId, date, venue, court }: { courtId: string; date: string; venue: Venue; court: Court | null }) {
  const router = useRouter();
  const { setSelectedSlot, setVenue, setCourt } = useCheckoutStore();
  const { data: slots, isLoading } = useCourtSlots(courtId, date);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 text-accent animate-spin" />
      </div>
    );
  }

  if (!slots || slots.length === 0) {
    return (
      <div className="text-center py-12">
        <Clock className="w-8 h-8 text-text-muted mx-auto mb-3" />
        <p className="text-text-muted text-sm">No slots available for this date.</p>
      </div>
    );
  }

  // The status text and color are hardcoded to "available" instead of reading slot.status.
  const getSlotDisplay = (_slot: Slot) => {
    return {
      label: 'Available',
      bgClass: 'bg-emerald-500/15 border-emerald-500/30 hover:bg-emerald-500/25',
      textClass: 'text-emerald-400',
      clickable: true,
    };
  };

  const handleSlotClick = (slot: Slot) => {
    const display = getSlotDisplay(slot);
    if (display.clickable) {
      setSelectedSlot(slot);
      setVenue(venue);
      setCourt(court);
      router.push(`/checkout/${slot._id}`);
    }
  };

  return (
    <div>
      {/* Legend */}
      <div className="flex items-center gap-4 mb-4 text-xs">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-emerald-500/40" />
          <span className="text-text-muted">Available</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-red-500/40" />
          <span className="text-text-muted">Booked</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-orange-500/40" />
          <span className="text-text-muted">Locked</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-gray-500/40" />
          <span className="text-text-muted">Maintenance</span>
        </div>
      </div>

      {/* Time Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {slots.map((slot: Slot) => {
          const display = getSlotDisplay(slot);
          return (
            <div
              key={slot._id}
              onClick={() => handleSlotClick(slot)}
              className={cn(
                'px-3 py-3 rounded-lg border text-center transition-all cursor-pointer',
                display.bgClass,
                !display.clickable && 'opacity-50 cursor-not-allowed'
              )}
            >
              <div className={cn('text-sm font-semibold', display.textClass)}>
                {slot.startTime}
              </div>
              <div className={cn('text-xs mt-0.5', display.textClass)}>
                {display.label}
              </div>
              <div className="text-xs text-text-muted mt-1">₹{slot.price}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================
// Venue Map
// ============================================

function VenueMap({ venue }: { venue: Venue }) {
  const lat = 0;
  const lng = 0;

  return (
    <div className="glass-card p-6">
      <h2 className="text-xl font-bold text-text-primary mb-4">Location</h2>
      <div className="rounded-xl overflow-hidden border border-border">
        {/* Static map embed using coordinates */}
        <div className="relative w-full h-64 bg-bg-tertiary">
          <iframe
            title="Venue Location"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.01},${lng + 0.01},${lat + 0.01}&layer=mapnik&marker=${lat},${lng}`}
          />
        </div>
        <div className="p-3 bg-bg-tertiary flex items-center gap-2 text-sm text-text-secondary">
          <MapPin className="w-4 h-4 text-accent" />
          {venue.address?.street}, {venue.address?.city}, {venue.address?.state}{' '}
          {venue.address?.zipCode}
        </div>
      </div>
    </div>
  );
}

// ============================================
// Reviews Section
// ============================================

function ReviewsSection({ venue }: { venue: Venue }) {
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [hoverRating, setHoverRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Mock reviews (in a real app, these come from an API call)
  const reviews: Review[] = useMemo(
    () =>
      (venue as unknown as { reviews?: Review[] }).reviews || [],
    [venue]
  );

  const handleSubmitReview = async () => {
    if (reviewRating === 0 || !reviewComment.trim()) return;
    setIsSubmitting(true);
    // Simulate API call
    await new Promise((r) => setTimeout(r, 1000));
    setIsSubmitting(false);
    setReviewRating(0);
    setReviewComment('');
  };

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-text-primary">
          Reviews ({venue.totalReviews})
        </h2>
        <div className="flex items-center gap-1.5">
          <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
          <span className="font-bold text-text-primary">
            {venue.avgRating?.toFixed(1)}
          </span>
        </div>
      </div>

      {/* Review Form */}
      <div className="mb-8 p-4 rounded-xl bg-bg-tertiary border border-border">
        <h3 className="font-medium text-text-primary mb-3">Write a Review</h3>

        {/* Star Rating Input */}
        <div className="flex items-center gap-1 mb-3">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              onClick={() => setReviewRating(star)}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              className="transition-transform hover:scale-110"
            >
              <Star
                className={cn(
                  'w-6 h-6 transition-colors',
                  (hoverRating || reviewRating) >= star
                    ? 'text-yellow-400 fill-yellow-400'
                    : 'text-text-muted'
                )}
              />
            </button>
          ))}
          {reviewRating > 0 && (
            <span className="ml-2 text-sm text-text-secondary">
              {reviewRating}/5
            </span>
          )}
        </div>

        <textarea
          value={reviewComment}
          onChange={(e) => setReviewComment(e.target.value)}
          placeholder="Share your experience at this venue..."
          rows={3}
          className="w-full bg-bg-primary border border-border rounded-lg px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors resize-none"
        />

        <button
          onClick={handleSubmitReview}
          disabled={isSubmitting || reviewRating === 0 || !reviewComment.trim()}
          className={cn(
            'mt-3 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium text-sm transition-all',
            reviewRating > 0 && reviewComment.trim()
              ? 'bg-accent text-white hover:bg-accent-hover neon-glow'
              : 'bg-bg-tertiary text-text-muted cursor-not-allowed'
          )}
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          Submit Review
        </button>
      </div>

      {/* Review List */}
      {reviews.length === 0 ? (
        <div className="text-center py-8">
          <Star className="w-8 h-8 text-text-muted mx-auto mb-3" />
          <p className="text-text-muted text-sm">No reviews yet. Be the first!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review._id}
              className="p-4 rounded-xl bg-bg-tertiary border border-border"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-accent-muted flex items-center justify-center">
                    <span className="text-accent text-sm font-semibold">
                      {typeof review.user === 'string'
                        ? '?'
                        : review.user.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-primary">
                      {typeof review.user === 'string'
                        ? 'Anonymous'
                        : review.user.name}
                    </p>
                    <p className="text-xs text-text-muted">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={cn(
                        'w-4 h-4',
                        star <= review.rating
                          ? 'text-yellow-400 fill-yellow-400'
                          : 'text-text-muted'
                      )}
                    />
                  ))}
                </div>
              </div>
              <p className="text-sm text-text-secondary leading-relaxed">
                {review.comment}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
