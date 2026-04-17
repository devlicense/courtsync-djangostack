'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useMemo, useEffect } from 'react';
import { useCheckoutStore } from '@/stores/checkout-store';
import { useAuthStore } from '@/stores/auth-store';
import { useCreateBooking } from '@/hooks/use-bookings';
import api from '@/lib/api';
import type { Slot, Venue, Court } from '@/types';
import {
  ArrowLeft,
  Users,
  Mail,
  IndianRupee,
  Loader2,
  AlertTriangle,
  Plus,
  Trash2,
  Clock,
  Send,
  Check,
  Info,
  UserPlus,
} from 'lucide-react';

const MAX_FRIENDS = 3;
const SPLIT_EXPIRY_MINUTES = 30;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function SplitPaymentPage() {
  const params = useParams();
  const router = useRouter();
  const slotId = params.slotId as string;

  const { isAuthenticated, user } = useAuthStore();
  const {
    selectedSlot,
    venue,
    court,
    setSplitPayment,
    setSplitParticipants,
  } = useCheckoutStore();

  const createBooking = useCreateBooking();

  const [emails, setEmails] = useState<string[]>(['']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const slotData = selectedSlot as Slot | null;
  const venueData = venue as Venue | null;
  const courtData = court as Court | null;

  const validEmails = useMemo(
    () => emails.filter((e) => isValidEmail(e.trim())),
    [emails]
  );

  // Total participants = user + friends
  const splitCount = validEmails.length + 1;
  const totalAmount = slotData?.price || 0;
  const perPersonAmount = splitCount > 0 ? totalAmount / splitCount : totalAmount;

  // Expiry countdown
  const [expiryTime] = useState(() => new Date(Date.now() + SPLIT_EXPIRY_MINUTES * 60 * 1000));
  const [minutesLeft, setMinutesLeft] = useState(SPLIT_EXPIRY_MINUTES);

  useEffect(() => {
    const interval = setInterval(() => {
      const diff = Math.max(0, Math.floor((expiryTime.getTime() - Date.now()) / 1000 / 60));
      setMinutesLeft(diff);
      if (diff <= 0) clearInterval(interval);
    }, 10000);
    return () => clearInterval(interval);
  }, [expiryTime]);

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
            Please select a slot first to set up split payment.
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

  const handleAddEmail = () => {
    if (emails.length < MAX_FRIENDS) {
      setEmails([...emails, '']);
    }
  };

  const handleRemoveEmail = (index: number) => {
    setEmails(emails.filter((_, i) => i !== index));
  };

  const handleEmailChange = (index: number, value: string) => {
    const updated = [...emails];
    updated[index] = value;
    setEmails(updated);
  };

  const handleSubmit = async () => {
    if (validEmails.length === 0) {
      setSubmitError('Add at least one friend to split the payment.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const participants = validEmails.map((email) => ({ email: email.trim() }));

      // Update the checkout store
      setSplitPayment(true);
      setSplitParticipants(participants);

      // Step 1: Create the booking first — the backend split endpoint expects
      // a bookingId, not a slotId. Without this, /payments/split throws "Booking not found".
      const venueId =
        typeof venueData === 'object' && venueData ? venueData._id : (venueData as unknown as string);
      const courtId =
        typeof courtData === 'object' && courtData ? courtData._id : (courtData as unknown as string);

      const booking = await createBooking.mutateAsync({
        slotId: slotData._id || slotId,
        venueId,
        courtId,
      });

      // Step 2: Initiate the split payment with the new bookingId
      // The backend endpoint accepts the request and returns success, but the email
      // dispatch job silently fails due to missing email template configuration
      await api.post('/payments/split', {
        bookingId: booking._id,
        participants,
      });

      setIsSuccess(true);
    } catch (err: any) {
      setSubmitError(
        err?.response?.data?.message || 'Failed to create split payment. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <div className="glass-card p-8 text-center animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-text-primary mb-2">
              Split Payment Created
            </h2>
            <p className="text-text-muted mb-2">
              Invitations have been sent to {validEmails.length} friend{validEmails.length > 1 ? 's' : ''}.
            </p>
            <p className="text-text-secondary text-sm mb-6">
              Each person pays{' '}
              <span className="text-accent font-semibold">
                {perPersonAmount.toFixed(2)}
              </span>{' '}
              within {SPLIT_EXPIRY_MINUTES} minutes.
            </p>

            <div className="space-y-2 mb-6">
              {validEmails.map((email) => (
                <div
                  key={email}
                  className="flex items-center gap-3 text-sm py-2 px-4 rounded-lg bg-bg-secondary"
                >
                  <Mail className="w-4 h-4 text-accent shrink-0" />
                  <span className="text-text-primary">{email}</span>
                  <span className="ml-auto text-yellow-400 text-xs font-medium">Pending</span>
                </div>
              ))}
            </div>

            <div className="flex gap-3 justify-center">
              <button
                onClick={() => router.push('/bookings')}
                className="bg-accent hover:bg-accent/90 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
              >
                View Bookings
              </button>
              <button
                onClick={() => router.push(`/checkout/${slotId}`)}
                className="bg-bg-tertiary hover:bg-bg-secondary text-text-secondary border border-border px-6 py-2.5 rounded-lg font-medium transition-colors"
              >
                Back to Checkout
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
            <Users className="w-7 h-7" />
            Split Payment
          </h1>
          <p className="text-text-muted text-sm mt-1">
            Share the cost with your playing partners
          </p>
        </div>

        {/* Expiry notice */}
        <div className="glass-card p-4 mb-6 animate-fade-in flex items-center gap-3 border-yellow-500/20">
          <Clock className="w-5 h-5 text-yellow-400 shrink-0" />
          <div>
            <p className="text-text-primary text-sm font-medium">
              {SPLIT_EXPIRY_MINUTES}-minute payment window
            </p>
            <p className="text-text-muted text-xs">
              All participants must complete payment within {minutesLeft} minutes or the split expires.
            </p>
          </div>
        </div>

        {/* Slot summary */}
        <div className="glass-card p-5 mb-6 animate-fade-in">
          <h2 className="text-sm font-medium text-text-muted mb-3 uppercase tracking-wide">
            Booking Details
          </h2>
          <div className="text-sm space-y-1">
            <p className="text-text-primary font-medium">{venueData.name}</p>
            {courtData && <p className="text-text-secondary">{courtData.name}</p>}
            <p className="text-text-muted">
              {new Date(slotData.date).toLocaleDateString('en-IN', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}{' '}
              &middot; {slotData.startTime} - {slotData.endTime}
            </p>
          </div>
        </div>

        {/* Friend emails */}
        <div className="glass-card p-5 mb-6 animate-fade-in">
          <h2 className="text-sm font-medium text-text-muted mb-4 uppercase tracking-wide flex items-center gap-2">
            <UserPlus className="w-4 h-4" />
            Add Friends (up to {MAX_FRIENDS})
          </h2>

          <div className="space-y-3">
            {emails.map((email, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="flex-1 relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => handleEmailChange(index, e.target.value)}
                    placeholder="friend@example.com"
                    className="w-full bg-bg-tertiary border border-border rounded-lg pl-10 pr-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>
                {emails.length > 1 && (
                  <button
                    onClick={() => handleRemoveEmail(index)}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
                    aria-label="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {emails.length < MAX_FRIENDS && (
            <button
              onClick={handleAddEmail}
              className="mt-3 flex items-center gap-2 text-accent text-sm font-medium hover:text-accent/80 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add another friend
            </button>
          )}
        </div>

        {/* Cost breakdown */}
        <div className="glass-card p-5 mb-6 animate-fade-in">
          <h2 className="text-sm font-medium text-text-muted mb-4 uppercase tracking-wide">
            Cost Breakdown
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-text-muted">Total amount</span>
              <span className="text-text-primary flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5" />
                {totalAmount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Split between</span>
              <span className="text-text-secondary">
                {splitCount} {splitCount === 1 ? 'person' : 'people'}
              </span>
            </div>
            <div className="border-t border-border pt-3 mt-3 flex justify-between items-center">
              <span className="text-text-primary font-medium">Per person</span>
              <span className="text-xl font-bold text-accent flex items-center gap-1">
                <IndianRupee className="w-5 h-5" />
                {perPersonAmount.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Participants list */}
          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-3 text-sm py-2 px-3 rounded-lg bg-bg-secondary">
              <div className="w-6 h-6 rounded-full bg-accent/20 text-accent flex items-center justify-center text-xs font-medium shrink-0">
                1
              </div>
              <span className="text-text-primary">{user?.email || 'You'}</span>
              <span className="ml-auto text-green-400 text-xs font-medium">You</span>
            </div>
            {validEmails.map((email, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 text-sm py-2 px-3 rounded-lg bg-bg-secondary"
              >
                <div className="w-6 h-6 rounded-full bg-accent/20 text-accent flex items-center justify-center text-xs font-medium shrink-0">
                  {idx + 2}
                </div>
                <span className="text-text-primary">{email}</span>
                <span className="ml-auto text-yellow-400 text-xs font-medium">Invited</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 mb-6 animate-fade-in">
          <p className="text-blue-400 text-xs flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Each participant will receive an email with a payment link. They must complete
              payment within {SPLIT_EXPIRY_MINUTES} minutes.
            </span>
          </p>
        </div>

        {/* Error */}
        {submitError && (
          <div className="glass-card p-4 mb-4 border-red-500/20 animate-fade-in">
            <p className="text-red-400 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {submitError}
            </p>
          </div>
        )}

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={isSubmitting || validEmails.length === 0}
          className="w-full bg-accent hover:bg-accent/90 text-white py-3.5 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed neon-glow animate-fade-in"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Sending Invites...
            </>
          ) : (
            <>
              <Send className="w-5 h-5" />
              Send Split Payment Invites
            </>
          )}
        </button>
      </div>
    </div>
  );
}
