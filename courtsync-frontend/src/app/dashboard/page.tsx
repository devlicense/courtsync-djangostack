'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Calendar, CheckCircle, Clock, Search, ArrowRight } from 'lucide-react';
import api from '@/lib/api';
import type { BookingStats, Booking, ApiResponse } from '@/types';

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['bookingStats'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<BookingStats>>('/users/bookings/stats');
      return res.data.data;
    },
  });

  const { data: recentBookings, isLoading: bookingsLoading } = useQuery({
    queryKey: ['recentBookings'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Booking[]>>('/bookings?limit=5');
      return res.data.data.bookings;
    },
  });

  const statCards = [
    {
      label: 'Upcoming Bookings',
      value: stats?.upcoming ?? 0,
      icon: Clock,
      color: 'text-blue-400',
      bgColor: 'bg-blue-400/10',
    },
    {
      label: 'Total Bookings',
      value: stats?.total ?? 0,
      icon: Calendar,
      color: 'text-accent',
      bgColor: 'bg-accent-muted',
    },
    {
      label: 'Completed',
      value: stats?.completed ?? 0,
      icon: CheckCircle,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-400/10',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-text-secondary text-sm mt-1">Welcome back to CourtSync</p>
        </div>
        <Link
          href="/venues"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-xl transition-all neon-glow text-sm"
        >
          <Search className="w-4 h-4" /> Find Courts
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
        {statCards.map((card) => (
          <div key={card.label} className="glass-card glass-card-hover p-6">
            {statsLoading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 w-24 bg-bg-tertiary rounded" />
                <div className="h-8 w-16 bg-bg-tertiary rounded" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-text-secondary">{card.label}</span>
                  <div className={`w-10 h-10 rounded-xl ${card.bgColor} flex items-center justify-center`}>
                    <card.icon className={`w-5 h-5 ${card.color}`} />
                  </div>
                </div>
                <p className="text-3xl font-bold">{card.value}</p>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Recent Bookings */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">Recent Bookings</h2>
          <Link
            href="/bookings"
            className="text-sm text-accent hover:text-accent-hover inline-flex items-center gap-1"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {bookingsLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse flex items-center gap-4 p-4 rounded-lg bg-bg-tertiary">
                <div className="w-10 h-10 rounded-lg bg-bg-elevated" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 bg-bg-elevated rounded" />
                  <div className="h-3 w-32 bg-bg-elevated rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : recentBookings && recentBookings.length > 0 ? (
          <div className="space-y-3">
            {recentBookings.map((booking: Booking) => (
              <Link
                key={booking._id}
                href={`/bookings/${booking._id}`}
                className="flex items-center gap-4 p-4 rounded-lg bg-bg-tertiary hover:bg-bg-elevated transition-colors group"
              >
                <div className="w-10 h-10 rounded-lg bg-accent-muted flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-accent" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">
                    {typeof booking.venue === 'object' ? booking.venue.name : 'Court Booking'}
                  </p>
                  <p className="text-xs text-text-muted mt-0.5">
                    {new Date(booking.bookingDate).toLocaleDateString()} &middot; {booking.startTime} - {booking.endTime}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
                      booking.status === 'confirmed'
                        ? 'bg-emerald-400/10 text-emerald-400'
                        : booking.status === 'completed'
                        ? 'bg-blue-400/10 text-blue-400'
                        : booking.status === 'cancelled'
                        ? 'bg-red-400/10 text-red-400'
                        : 'bg-yellow-400/10 text-yellow-400'
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-accent transition-colors" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-text-muted mx-auto mb-3" />
            <p className="text-text-secondary text-sm">No bookings yet</p>
            <Link
              href="/venues"
              className="inline-flex items-center gap-2 mt-4 text-sm text-accent hover:text-accent-hover"
            >
              <Search className="w-4 h-4" /> Find a court to book
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
