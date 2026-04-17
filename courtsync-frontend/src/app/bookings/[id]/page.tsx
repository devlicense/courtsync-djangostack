'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useBooking, useCancelBooking } from '@/hooks/use-bookings';
import { useAuthStore } from '@/stores/auth-store';
import api from '@/lib/api';
import type { Booking, Venue, Court, Slot } from '@/types';
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  IndianRupee,
  Download,
  XCircle,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Info,
} from 'lucide-react';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  locked: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  confirmed: 'bg-green-500/20 text-green-400 border-green-500/30',
  completed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
};

const paymentStatusColors: Record<string, string> = {
  pending: 'text-yellow-400',
  paid: 'text-green-400',
  refunded: 'text-blue-400',
  partially_refunded: 'text-blue-400',
  failed: 'text-red-400',
};

function getVenueName(venue: Venue | string): string {
  return typeof venue === 'object' ? venue.name : 'Unknown Venue';
}

function getVenueAddress(venue: Venue | string): string {
  if (typeof venue === 'object' && venue.address) {
    const a = venue.address;
    return [a.street, a.city, a.state, a.zipCode].filter(Boolean).join(', ');
  }
  return '';
}

function getCourtName(court: Court | string): string {
  return typeof court === 'object' ? court.name : 'Unknown Court';
}

function getCourtSurface(court: Court | string): string {
  return typeof court === 'object' ? court.surface : '';
}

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

export default function BookingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { isAuthenticated } = useAuthStore();

  const { data: booking, isLoading, isError } = useBooking(id);
  const cancelMutation = useCancelBooking();

  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  if (!isAuthenticated) {
    router.push('/auth/login');
    return null;
  }

  const handleCancel = () => {
    cancelMutation.mutate(
      { id, reason: cancelReason },
      {
        onSuccess: () => {
          setShowCancelDialog(false);
          setCancelReason('');
        },
      }
    );
  };

  const handleDownloadReceipt = async () => {
    try {
      const res = await api.get(`/export/receipt/${id}`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `receipt-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download receipt:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="text-center text-text-muted">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-accent" />
          <p>Loading booking details...</p>
        </div>
      </div>
    );
  }

  if (isError || !booking) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="glass-card p-8 text-center max-w-md">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <p className="text-red-400 font-medium mb-2">Booking not found</p>
          <p className="text-text-muted text-sm mb-4">
            This booking may have been removed or you may not have access.
          </p>
          <button
            onClick={() => router.push('/bookings')}
            className="bg-accent hover:bg-accent/90 text-white px-5 py-2 rounded-lg font-medium transition-colors"
          >
            Back to Bookings
          </button>
        </div>
      </div>
    );
  }

  const b: Booking = booking;
  const isCancellable = b.status === 'pending' || b.status === 'confirmed' || b.status === 'locked';
  const isCompleted = b.status === 'completed' || b.status === 'confirmed';

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Back button */}
        <button
          onClick={() => router.push('/bookings')}
          className="flex items-center gap-2 text-text-muted hover:text-text-primary mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back to Bookings</span>
        </button>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-6 animate-fade-in">
          <div>
            <h1 className="text-2xl font-bold text-text-primary mb-1">
              Booking Details
            </h1>
            <p className="text-text-muted text-sm">
              ID: {b._id.slice(-8).toUpperCase()}
            </p>
          </div>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${
              statusColors[b.status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30'
            }`}
          >
            {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
          </span>
        </div>

        {/* Venue & Court info */}
        <div className="glass-card p-6 mb-4 animate-fade-in">
          <h2 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-accent" />
            Venue & Court
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-text-muted">Venue</span>
              <span className="text-text-primary font-medium">{getVenueName(b.venue)}</span>
            </div>
            {getVenueAddress(b.venue) && (
              <div className="flex justify-between">
                <span className="text-text-muted">Address</span>
                <span className="text-text-secondary text-right max-w-[60%]">
                  {getVenueAddress(b.venue)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-text-muted">Court</span>
              <span className="text-text-primary font-medium">{getCourtName(b.court)}</span>
            </div>
            {getCourtSurface(b.court) && (
              <div className="flex justify-between">
                <span className="text-text-muted">Surface</span>
                <span className="text-text-secondary capitalize">{getCourtSurface(b.court)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Schedule */}
        <div className="glass-card p-6 mb-4 animate-fade-in">
          <h2 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-accent" />
            Schedule
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-text-muted">Date</span>
              <span className="text-text-primary font-medium">{formatDate(b.bookingDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Time</span>
              <span className="text-text-primary font-medium">
                {formatTime(b.startTime)} - {formatTime(b.endTime)}
              </span>
            </div>
            {b.isRecurring && (
              <div className="flex justify-between">
                <span className="text-text-muted">Recurring</span>
                <span className="text-text-secondary">{b.recurringWeeks} weeks</span>
              </div>
            )}
          </div>
        </div>

        {/* Payment info */}
        <div className="glass-card p-6 mb-4 animate-fade-in">
          <h2 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-accent" />
            Payment
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-text-muted">Amount</span>
              <span className="text-text-primary font-semibold flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5" />
                {b.totalAmount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Payment Status</span>
              <span
                className={`font-medium capitalize ${
                  paymentStatusColors[b.paymentStatus] || 'text-text-secondary'
                }`}
              >
                {b.paymentStatus.replace('_', ' ')}
              </span>
            </div>
            {b.refundAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-text-muted">Refund Amount</span>
                <span className="text-blue-400 font-medium flex items-center gap-1">
                  <IndianRupee className="w-3.5 h-3.5" />
                  {b.refundAmount.toFixed(2)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Cancellation reason */}
        {b.status === 'cancelled' && b.cancellationReason && (
          <div className="glass-card p-6 mb-4 animate-fade-in border-red-500/20">
            <h2 className="text-lg font-semibold text-red-400 mb-2 flex items-center gap-2">
              <XCircle className="w-5 h-5" />
              Cancellation Reason
            </h2>
            <p className="text-text-secondary text-sm">{b.cancellationReason}</p>
          </div>
        )}

        {/* Notes */}
        {b.notes && (
          <div className="glass-card p-6 mb-4 animate-fade-in">
            <h2 className="text-lg font-semibold text-text-primary mb-2 flex items-center gap-2">
              <Info className="w-5 h-5 text-accent" />
              Notes
            </h2>
            <p className="text-text-secondary text-sm">{b.notes}</p>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-3 mt-6 animate-fade-in">
          {isCompleted && (
            <button
              onClick={handleDownloadReceipt}
              className="flex items-center justify-center gap-2 bg-accent-muted hover:bg-accent/20 text-accent px-5 py-2.5 rounded-lg font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Download Receipt
            </button>
          )}

          {isCancellable && (
            <button
              onClick={() => setShowCancelDialog(true)}
              className="flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 px-5 py-2.5 rounded-lg font-medium transition-colors"
            >
              <XCircle className="w-4 h-4" />
              Cancel Booking
            </button>
          )}
        </div>

        {/* Cancel confirmation dialog */}
        {showCancelDialog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="glass-card p-6 max-w-md w-full animate-fade-in">
              <h3 className="text-lg font-semibold text-text-primary mb-2">
                Cancel Booking
              </h3>
              <p className="text-text-muted text-sm mb-1">
                Are you sure you want to cancel this booking?
              </p>
              <p className="text-green-400 text-sm mb-4 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                You will receive a 100% refund.
              </p>

              <div className="mb-4">
                <label className="block text-text-secondary text-sm mb-1.5">
                  Reason (optional)
                </label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Tell us why you're cancelling..."
                  rows={3}
                  className="w-full bg-bg-tertiary border border-border rounded-lg px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-accent resize-none"
                />
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => {
                    setShowCancelDialog(false);
                    setCancelReason('');
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
                >
                  Keep Booking
                </button>
                <button
                  onClick={handleCancel}
                  disabled={cancelMutation.isPending}
                  className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                >
                  {cancelMutation.isPending && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  Confirm Cancellation
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
