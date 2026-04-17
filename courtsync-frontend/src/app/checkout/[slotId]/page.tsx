'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { useCheckoutStore } from '@/stores/checkout-store';
import { useAuthStore } from '@/stores/auth-store';
import {
  useCreateBooking,
  useCreatePayment,
  useVerifyPayment,
} from '@/hooks/use-bookings';
import { useLockSlot } from '@/hooks/use-venues';
import type { Slot, Venue, Court } from '@/types';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  IndianRupee,
  CreditCard,
  Wallet,
  Smartphone,
  Building2,
  Loader2,
  ShieldCheck,
  Timer,
  Check,
  AlertTriangle,
  Repeat,
  Users,
} from 'lucide-react';

const PAYMENT_METHODS = [
  { id: 'card', label: 'Credit / Debit Card', icon: CreditCard },
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'net_banking', label: 'Net Banking', icon: Building2 },
] as const;

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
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

function CountdownTimer({ expiresAt }: { expiresAt: string }) {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    // The expiresAt from the store may not match the actual server lock expiry time
    const calcRemaining = () => {
      const diff = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      return diff;
    };

    setSecondsLeft(calcRemaining());
    const interval = setInterval(() => {
      const remaining = calcRemaining();
      setSecondsLeft(remaining);
      if (remaining <= 0) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const isUrgent = secondsLeft < 60;

  if (secondsLeft <= 0) {
    return (
      <div className="flex items-center gap-2 text-red-400 text-sm font-medium">
        <AlertTriangle className="w-4 h-4" />
        Slot lock expired. Please start over.
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-2 text-sm font-medium ${
        isUrgent ? 'text-red-400' : 'text-yellow-400'
      }`}
    >
      <Timer className="w-4 h-4" />
      <span>
        Slot held for {minutes}:{seconds.toString().padStart(2, '0')}
      </span>
    </div>
  );
}

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const slotId = params.slotId as string;

  const { isAuthenticated } = useAuthStore();
  const {
    selectedSlot,
    venue,
    court,
    step,
    paymentMethod,
    lockExpiresAt,
    setStep,
    setPaymentMethod,
    setLockExpiresAt,
    reset,
  } = useCheckoutStore();

  const lockSlot = useLockSlot();
  const createBooking = useCreateBooking();
  const createPayment = useCreatePayment();
  const verifyPayment = useVerifyPayment();

  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [lockError, setLockError] = useState<string | null>(null);

  const slotData = selectedSlot as Slot | null;
  const venueData = venue as Venue | null;
  const courtData = (court || null) as Court | null;

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isAuthenticated, router]);

  // Lock the slot when entering checkout
  useEffect(() => {
    if (slotId && !lockExpiresAt) {
      lockSlot.mutate(slotId, {
        onSuccess: (data: any) => {
          const expiry = data?.lockExpiresAt || new Date(Date.now() + 5 * 60 * 1000).toISOString();
          setLockExpiresAt(expiry);
          setLockError(null);
        },
        onError: (err: any) => {
          const message =
            err?.response?.data?.message ||
            'This slot is no longer available. It may have just been booked or locked by someone else.';
          setLockError(message);
        },
      });
    }
  }, [slotId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleConfirmPayment = useCallback(async () => {
    if (!slotData || !venueData || !courtData) return;

    setIsProcessing(true);
    setPaymentError(null);

    try {
      // Step 1: Create booking
      const bookingResult = await createBooking.mutateAsync({
        slotId: slotData._id || slotId,
        venueId: typeof venueData === 'object' ? venueData._id : venueData,
        courtId: typeof courtData === 'object' ? courtData?._id : courtData,
      });

      // Step 2: Create payment order
      const paymentOrder = await createPayment.mutateAsync({
        bookingId: bookingResult._id,
        method: paymentMethod,
      });

      // Step 3: Simulate payment gateway redirect (mock)
      // In production, this would redirect to Razorpay/Stripe
      const mockPaymentId = `pay_mock_${Date.now()}`;
      const mockSignature = `sig_mock_${Date.now()}`;

      await verifyPayment.mutateAsync({
        gateway_order_id: paymentOrder.gatewayOrderId || paymentOrder.orderId,
        gateway_payment_id: mockPaymentId,
        gateway_signature: mockSignature,
      });

      // Success — navigate to bookings
      reset();
      router.push('/bookings');
    } catch (err: any) {
      setPaymentError(
        err?.response?.data?.message || 'Payment failed. Please try again.'
      );
    } finally {
      setIsProcessing(false);
    }
  }, [slotData, venueData, courtData, slotId, paymentMethod, createBooking, createPayment, verifyPayment, reset, router]);

  if (!isAuthenticated) return null;

  if (!slotData || !venueData) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="glass-card p-8 text-center max-w-md animate-fade-in">
          <AlertTriangle className="w-10 h-10 text-yellow-400 mx-auto mb-3" />
          <h2 className="text-xl font-semibold text-text-primary mb-2">
            Checkout Session Lost
          </h2>
          <p className="text-text-muted text-sm mb-6">
            Your checkout session has expired or was lost. Please select a slot again.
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

  // If the lock API call failed (slot is booked/locked/unavailable),
  // surface the error instead of silently showing a checkout page with no timer.
  if (lockError) {
    const venueId = typeof venueData === 'object' ? venueData._id : venueData;
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="glass-card p-8 text-center max-w-md animate-fade-in">
          <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <h2 className="text-xl font-semibold text-text-primary mb-2">
            Slot Unavailable
          </h2>
          <p className="text-text-muted text-sm mb-6">{lockError}</p>
          <button
            onClick={() => {
              reset();
              router.push(venueId ? `/venues/${venueId}` : '/');
            }}
            className="bg-accent hover:bg-accent/90 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
          >
            Choose Another Slot
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Back */}
        <button
          onClick={() => {
            if (step > 1) {
              handleBack();
            } else {
              reset();
              router.back();
            }
          }}
          className="flex items-center gap-2 text-text-muted hover:text-text-primary mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">{step > 1 ? 'Previous Step' : 'Back'}</span>
        </button>

        {/* Header + Timer */}
        <div className="flex items-center justify-between mb-6 animate-fade-in">
          <div>
            <h1 className="text-2xl font-bold gradient-text">Checkout</h1>
            <p className="text-text-muted text-sm mt-1">Step {step} of 3</p>
          </div>
          {lockExpiresAt && <CountdownTimer expiresAt={lockExpiresAt} />}
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-8 animate-fade-in">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                  s < step
                    ? 'bg-accent text-white'
                    : s === step
                    ? 'bg-accent text-white neon-glow'
                    : 'bg-bg-tertiary text-text-muted border border-border'
                }`}
              >
                {s < step ? <Check className="w-4 h-4" /> : s}
              </div>
              {s < 3 && (
                <div
                  className={`flex-1 h-0.5 rounded ${
                    s < step ? 'bg-accent' : 'bg-border'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: Slot Summary */}
        {step === 1 && (
          <div className="space-y-4 animate-fade-in">
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold text-text-primary mb-4">
                Booking Summary
              </h2>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-accent shrink-0" />
                  <div>
                    <p className="text-text-primary font-medium">{venueData.name}</p>
                    {venueData.address && (
                      <p className="text-text-muted text-xs">
                        {venueData.address.city}, {venueData.address.state}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-text-muted shrink-0 opacity-0" />
                  <p className="text-text-secondary">
                    Court: <span className="text-text-primary font-medium">{courtData?.name}</span>
                    {courtData?.surface && (
                      <span className="text-text-muted ml-2 capitalize">({courtData?.surface})</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <CalendarDays className="w-5 h-5 text-accent shrink-0" />
                  <p className="text-text-primary">{formatDate(slotData.date)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-accent shrink-0" />
                  <p className="text-text-primary">
                    {formatTime(slotData.startTime)} - {formatTime(slotData.endTime)}
                  </p>
                </div>
              </div>

              <div className="border-t border-border mt-5 pt-4 flex justify-between items-center">
                <span className="text-text-muted text-sm">Total Price</span>
                <span className="text-xl font-bold text-text-primary flex items-center gap-1">
                  <IndianRupee className="w-5 h-5" />
                  {slotData.price.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Alternate checkout flows */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => router.push(`/checkout/${slotId}/recurring`)}
                className="glass-card p-4 text-left hover:border-accent/40 transition-all group"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center group-hover:bg-accent/25 transition-colors">
                    <Repeat className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-text-primary">
                    Make it Recurring
                  </span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  Book this slot every week for the next few weeks in one go.
                </p>
              </button>

              <button
                onClick={() => router.push(`/checkout/${slotId}/split`)}
                className="glass-card p-4 text-left hover:border-accent/40 transition-all group"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center group-hover:bg-accent/25 transition-colors">
                    <Users className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-text-primary">
                    Split with Friends
                  </span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  Invite up to 3 friends to share the cost via email.
                </p>
              </button>
            </div>

            <button
              onClick={handleNext}
              className="w-full bg-accent hover:bg-accent/90 text-white py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              Choose Payment Method
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Step 2: Payment Method */}
        {step === 2 && (
          <div className="space-y-4 animate-fade-in">
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold text-text-primary mb-4">
                Select Payment Method
              </h2>
              <div className="space-y-3">
                {PAYMENT_METHODS.map((method) => {
                  const Icon = method.icon;
                  const isSelected = paymentMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      onClick={() => setPaymentMethod(method.id)}
                      className={`w-full flex items-center gap-4 p-4 rounded-lg border transition-all ${
                        isSelected
                          ? 'border-accent bg-accent/10 text-accent'
                          : 'border-border bg-bg-tertiary text-text-secondary hover:border-accent/40'
                      }`}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      <span className="font-medium">{method.label}</span>
                      {isSelected && (
                        <Check className="w-5 h-5 ml-auto" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleNext}
              className="w-full bg-accent hover:bg-accent/90 text-white py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              Review & Pay
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Step 3: Confirm & Pay */}
        {step === 3 && (
          <div className="space-y-4 animate-fade-in">
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold text-text-primary mb-4">
                Confirm Your Booking
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-muted">Venue</span>
                  <span className="text-text-primary font-medium">{venueData.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Court</span>
                  <span className="text-text-primary">{courtData?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Date</span>
                  <span className="text-text-primary">{formatDate(slotData.date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Time</span>
                  <span className="text-text-primary">
                    {formatTime(slotData.startTime)} - {formatTime(slotData.endTime)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Payment</span>
                  <span className="text-text-primary capitalize">
                    {paymentMethod.replace('_', ' ')}
                  </span>
                </div>

                <div className="border-t border-border pt-3 mt-3 flex justify-between items-center">
                  <span className="text-text-primary font-medium">Total</span>
                  <span className="text-xl font-bold text-accent flex items-center gap-1">
                    <IndianRupee className="w-5 h-5" />
                    {slotData.price.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {paymentError && (
              <div className="glass-card p-4 border-red-500/20">
                <p className="text-red-400 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {paymentError}
                </p>
              </div>
            )}

            <div className="flex items-center gap-2 text-text-muted text-xs px-1">
              <ShieldCheck className="w-4 h-4 shrink-0 text-green-400" />
              <span>Your payment is secure and encrypted.</span>
            </div>

            <button
              onClick={handleConfirmPayment}
              disabled={isProcessing}
              className="w-full bg-accent hover:bg-accent/90 text-white py-3.5 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed neon-glow"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing Payment...
                </>
              ) : (
                <>
                  <CreditCard className="w-5 h-5" />
                  Pay {slotData.price.toFixed(2)}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
