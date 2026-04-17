'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { DollarSign, Calendar, TrendingUp, BarChart3, Building2, Settings, Star, Plus } from 'lucide-react';
import api from '@/lib/api';
import type { ApiResponse, RevenueDataPoint, Venue } from '@/types';

interface BookingCountData {
  _id: string;
  count: number;
}

export default function OwnerDashboardPage() {
  const { data: revenue, isLoading: revenueLoading } = useQuery({
    queryKey: ['ownerRevenue'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<RevenueDataPoint[]>>('/analytics/owner/revenue');
      return res.data.data.revenue;
    },
  });

  const { data: bookings, isLoading: bookingsLoading } = useQuery({
    queryKey: ['ownerBookings'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<BookingCountData[]>>('/analytics/owner/bookings');
      return res.data.data.bookings;
    },
  });

  const { data: venues, isLoading: venuesLoading } = useQuery({
    queryKey: ['ownerVenues'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Venue[]>>('/analytics/owner/venues');
      return res.data.data.venues;
    },
  });

  const totalRevenue = revenue?.reduce((sum, r) => sum + r.total, 0) ?? 0;
  const totalBookings = bookings?.reduce((sum, b) => sum + b.count, 0) ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Owner Dashboard</h1>
          <p className="text-text-secondary text-sm mt-1">Venue analytics and performance</p>
        </div>
        <Link
          href="/owner/onboarding"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-xl transition-all neon-glow text-sm"
        >
          <Plus className="w-4 h-4" /> Add Venue
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-text-secondary">Total Revenue</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-400/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <p className="text-3xl font-bold">
            {revenueLoading ? '...' : `₹${totalRevenue.toLocaleString()}`}
          </p>
        </div>
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-text-secondary">Total Bookings</span>
            <div className="w-10 h-10 rounded-xl bg-accent-muted flex items-center justify-center">
              <Calendar className="w-5 h-5 text-accent" />
            </div>
          </div>
          <p className="text-3xl font-bold">
            {bookingsLoading ? '...' : totalBookings.toLocaleString()}
          </p>
        </div>
      </div>

      {/* My Venues */}
      <div className="glass-card p-6 mb-10">
        <div className="flex items-center gap-2 mb-6">
          <Building2 className="w-5 h-5 text-accent" />
          <h2 className="text-lg font-semibold">My Venues</h2>
        </div>
        {venuesLoading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="animate-pulse h-16 bg-bg-tertiary rounded-lg" />
            ))}
          </div>
        ) : venues && venues.length > 0 ? (
          <div className="space-y-3">
            {venues.map((venue: Venue) => (
              <div key={venue._id} className="flex items-center justify-between p-4 rounded-lg bg-bg-tertiary hover:bg-bg-elevated transition-colors">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-accent-muted flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-5 h-5 text-accent" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-text-primary truncate">{venue.name}</p>
                    <p className="text-xs text-text-muted">{venue.address?.city}, {venue.address?.state}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Link
                    href={`/owner/venues/${venue._id}/reviews`}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-bg-secondary border border-border text-text-secondary hover:text-accent hover:border-accent transition-colors inline-flex items-center gap-1"
                  >
                    <Star className="w-3 h-3" /> Reviews
                  </Link>
                  <Link
                    href={`/owner/venues/${venue._id}/manage`}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-accent text-white hover:bg-accent-hover transition-colors inline-flex items-center gap-1"
                  >
                    <Settings className="w-3 h-3" /> Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Building2 className="w-10 h-10 text-text-muted mx-auto mb-2" />
            <p className="text-text-muted text-sm">No venues yet</p>
            <Link href="/owner/onboarding" className="text-accent text-sm hover:underline mt-2 inline-block">
              Create your first venue
            </Link>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Revenue Table */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold">Revenue Breakdown</h2>
          </div>
          {revenueLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse h-10 bg-bg-tertiary rounded" />
              ))}
            </div>
          ) : revenue && revenue.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                      Period
                    </th>
                    <th className="text-right text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                      Revenue
                    </th>
                    <th className="text-right text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                      Bookings
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {revenue.map((row) => (
                    <tr key={row._id} className="hover:bg-bg-tertiary transition-colors">
                      <td className="py-3 px-4 text-sm text-text-primary">{row._id}</td>
                      <td className="py-3 px-4 text-sm text-right text-emerald-400 font-medium">
                        ₹{row.total.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-right text-text-secondary">
                        {row.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8">
              <TrendingUp className="w-10 h-10 text-text-muted mx-auto mb-2" />
              <p className="text-text-muted text-sm">No revenue data</p>
            </div>
          )}
        </div>

        {/* Bookings Table */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-6">
            <BarChart3 className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold">Booking Counts</h2>
          </div>
          {bookingsLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse h-10 bg-bg-tertiary rounded" />
              ))}
            </div>
          ) : bookings && bookings.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                      Period
                    </th>
                    <th className="text-right text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                      Count
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {bookings.map((row) => (
                    <tr key={row._id} className="hover:bg-bg-tertiary transition-colors">
                      <td className="py-3 px-4 text-sm text-text-primary">{row._id}</td>
                      <td className="py-3 px-4 text-sm text-right text-accent font-medium">
                        {row.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8">
              <BarChart3 className="w-10 h-10 text-text-muted mx-auto mb-2" />
              <p className="text-text-muted text-sm">No booking data</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
