'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import { useCheckoutStore } from '@/stores/checkout-store';
import { useAuthStore } from '@/stores/auth-store';
import { useRecurringBooking } from '@/hooks/use-bookings';
import type { Slot, Venue, Court } from '@/types';
import {
  ArrowLeft,
  CalendarDays,
  CalendarRange,
  Clock,
  MapPin,
  IndianRupee,
  Repeat,
  Loader2,
  AlertTriangle,
  Check,
  Info,
} from 'lucide-react';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatTime(timeStr: string): string {
  const [h, m] = timeStr.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${m} ${ampm}`;
}

function generateRecurringDates(baseDate: string, weeks: number): string[] {
  const dates: string[] = [];
  const base = new Date(baseDate);
  for (let i = 0; i < weeks; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() + i * 7);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

export default function RecurringBookingPage() {
  const params = useParams();
  const router = useRouter();
  const slotId = params.slotId as string;

  const { isAuthenticated } = useAuthStore();
  const { selectedSlot, venue, court } = useCheckoutStore();
  const recurringBooking = useRecurringBooking();

  const [weeks, setWeeks] = useState(4);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const slotData = selectedSlot as Slot | null;
  const venueData = venue as Venue | null;
  const courtData = court as Court | null;

  const recurringDates = useMemo(() => {
    if (!slotData?.date) return [];
    return generateRecurringDates(slotData.date, weeks);
  }, [slotData?.date, weeks]);

  const dayOfWeek = slotData ? new Date(slotData.date).getDay() : 0;
  const totalPrice = slotData ? slotData.price * weeks : 0;

  if (!isAuthenticated) {
    router.push('/auth/login');
    return null;
  }

  if (!slotData || !venueData) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="glass-card p-8 text-center max-w-md animate-fade-in">
          <AlertTriangle className="w-10 h-10 text-yellow-400 mx-auto mb-3" />
          <h2 className="text-xl font-semibold text-text-primary mb-2">
            Session Lost
          </h2>
          <p className="text-text-muted text-sm mb-6">
            Please select a slot first to set up recurring bookings.
          </p>
          <button
            onClick={() => router.push('/')}
            className="bg-accent hover:bg-accent/90 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
          >
            Browse Venues
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await recurringBooking.mutateAsync({
        slotId: slotData._id || slotId,
        weeks,
        dayOfWeek,
      });
      router.push('/bookings');
    } catch {
      // Error toast handled by the hook
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Back */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-text-muted hover:text-text-primary mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back</span>
        </button>

        {/* Header */}
        <div className="mb-6 animate-fade-in">
          <h1 className="text-2xl font-bold gradient-text flex items-center gap-3">
            <Repeat className="w-7 h-7" />
            Recurring Booking
          </h1>
          <p className="text-text-muted text-sm mt-1">
            Book the same slot every week for multiple weeks
          </p>
        </div>

        {/* Base slot info */}
        <div className="glass-card p-5 mb-6 animate-fade-in">
          <h2 className="text-sm font-medium text-text-muted mb-3 uppercase tracking-wide">
            Base Slot
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-text-primary">
              <MapPin className="w-4 h-4 text-accent shrink-0" />
              <span className="font-medium">{venueData.name}</span>
              {courtData && (
                <span className="text-text-muted">/ {courtData.name}</span>
              )}
            </div>
            <div className="flex items-center gap-2 text-text-secondary">
              <CalendarDays className="w-4 h-4 text-accent shrink-0" />
              <span>{formatDate(slotData.date)}</span>
            </div>
            <div className="flex items-center gap-2 text-text-secondary">
              <Clock className="w-4 h-4 text-accent shrink-0" />
              <span>
                {formatTime(slotData.startTime)} - {formatTime(slotData.endTime)}
              </span>
            </div>
          </div>
        </div>

        {/* Weeks selector */}
        <div className="glass-card p-5 mb-6 animate-fade-in">
          <h2 className="text-sm font-medium text-text-muted mb-4 uppercase tracking-wide">
            Number of Weeks
          </h2>
          <div className="grid grid-cols-6 gap-2">
            {Array.from({ length: 11 }, (_, i) => i + 2).map((w) => (
              <button
                key={w}
                onClick={() => setWeeks(w)}
                className={`py-2.5 rounded-lg text-sm font-medium transition-all ${
                  weeks === w
                    ? 'bg-accent text-white neon-glow'
                    : 'bg-bg-tertiary text-text-secondary border border-border hover:border-accent/40'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        {/* Scheduled dates */}
        <div className="glass-card p-5 mb-6 animate-fade-in">
          <h2 className="text-sm font-medium text-text-muted mb-4 uppercase tracking-wide flex items-center gap-2">
            <CalendarRange className="w-4 h-4" />
            Scheduled Dates ({recurringDates.length})
          </h2>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {recurringDates.map((date, idx) => (
              <div
                key={date}
                className="flex items-center gap-3 text-sm py-2 px-3 rounded-lg bg-bg-secondary"
              >
                <div className="w-6 h-6 rounded-full bg-accent/20 text-accent flex items-center justify-center text-xs font-medium shrink-0">
                  {idx + 1}
                </div>
                <span className="text-text-primary">{formatDate(date)}</span>
                <span className="text-text-muted ml-auto">
                  {formatTime(slotData.startTime)} - {formatTime(slotData.endTime)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
            <p className="text-yellow-400 text-xs flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                If any week&apos;s slot is unavailable, the booking for that week will be
                skipped. All other weeks will still be booked.
              </span>
            </p>
          </div>
        </div>

        {/* Price summary */}
        <div className="glass-card p-5 mb-6 animate-fade-in">
          <div className="flex justify-between items-center text-sm mb-2">
            <span className="text-text-muted">Per session</span>
            <span className="text-text-secondary flex items-center gap-1">
              <IndianRupee className="w-3.5 h-3.5" />
              {slotData.price.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm mb-3">
            <span className="text-text-muted">Sessions</span>
            <span className="text-text-secondary">{weeks} weeks</span>
          </div>
          <div className="border-t border-border pt-3 flex justify-between items-center">
            <span className="text-text-primary font-medium">Total</span>
            <span className="text-xl font-bold text-accent flex items-center gap-1">
              <IndianRupee className="w-5 h-5" />
              {totalPrice.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full bg-accent hover:bg-accent/90 text-white py-3.5 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed neon-glow animate-fade-in"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Creating Recurring Bookings...
            </>
          ) : (
            <>
              <Check className="w-5 h-5" />
              Book {weeks} Weeks for {totalPrice.toFixed(2)}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
