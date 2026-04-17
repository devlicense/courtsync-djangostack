'use client';

import { useBookings } from '@/hooks/use-bookings';
import { useAuthStore } from '@/stores/auth-store';
import { useRouter } from 'next/navigation';
import type { Booking, Venue, Court } from '@/types';
import {
  CalendarDays,
  Clock,
  MapPin,
  IndianRupee,
  Loader2,
  AlertCircle,
  Ticket,
} from 'lucide-react';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  locked: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  confirmed: 'bg-green-500/20 text-green-400 border-green-500/30',
  completed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
};

function getVenueName(venue: Venue | string): string {
  return typeof venue === 'object' ? venue.name : 'Unknown Venue';
}

function getCourtName(court: Court | string): string {
  return typeof court === 'object' ? court.name : 'Unknown Court';
}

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

export default function BookingsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  const { data: bookings, isLoading, isError, error } = useBookings();

  if (!isAuthenticated) {
    router.push('/auth/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold gradient-text mb-2">My Bookings</h1>
          <p className="text-text-muted">
            View and manage all your court bookings
          </p>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-24 text-text-muted">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent" />
            <p>Loading your bookings...</p>
          </div>
        )}

        {/* Error state */}
        {isError && (
          <div className="glass-card p-6 text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <p className="text-red-400 font-medium mb-1">Failed to load bookings</p>
            <p className="text-text-muted text-sm">
              {(error as any)?.response?.data?.message || 'Something went wrong. Please try again.'}
            </p>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !isError && (!bookings || bookings.length === 0) && (
          <div className="glass-card p-12 text-center animate-fade-in">
            <Ticket className="w-14 h-14 text-text-muted mx-auto mb-4 opacity-50" />
            <h3 className="text-xl font-semibold text-text-primary mb-2">
              No bookings yet
            </h3>
            <p className="text-text-muted mb-6">
              Browse venues and book your first badminton court!
            </p>
            <button
              onClick={() => router.push('/')}
              className="bg-accent hover:bg-accent/90 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
            >
              Explore Venues
            </button>
          </div>
        )}

        {!isLoading && bookings && bookings.length > 0 && (
          <div className="space-y-4 animate-fade-in">
            {bookings.map((booking: Booking) => (
              <button
                key={booking._id}
                onClick={() => router.push(`/bookings/${booking._id}`)}
                className="glass-card w-full p-5 text-left hover:border-accent/40 transition-all duration-200 group"
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Left: details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-lg font-semibold text-text-primary truncate group-hover:text-accent transition-colors">
                        {getVenueName(booking.venue)}
                      </h3>
                      <span
                        className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          statusColors[booking.status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30'
                        }`}
                      >
                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-text-secondary">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-text-muted shrink-0" />
                        <span className="truncate">{getCourtName(booking.court)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CalendarDays className="w-4 h-4 text-text-muted shrink-0" />
                        <span>{formatDate(booking.bookingDate)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-text-muted shrink-0" />
                        <span>
                          {formatTime(booking.startTime)} - {formatTime(booking.endTime)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <IndianRupee className="w-4 h-4 text-text-muted shrink-0" />
                        <span className="font-medium text-text-primary">
                          {booking.totalAmount.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
