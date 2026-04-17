'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Users, Calendar, Building2, DollarSign, Shield, MessageSquare, ScrollText, Webhook, ChevronRight } from 'lucide-react';
import api from '@/lib/api';
import type { ApiResponse, AdminStats } from '@/types';

export default function AdminDashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['adminStats'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<AdminStats>>('/admin/stats');
      return res.data.data;
    },
  });

  const statCards = [
    {
      label: 'Total Users',
      value: stats?.totalUsers ?? 0,
      icon: Users,
      color: 'text-blue-400',
      bgColor: 'bg-blue-400/10',
    },
    {
      label: 'Total Bookings',
      value: stats?.totalBookings ?? 0,
      icon: Calendar,
      color: 'text-accent',
      bgColor: 'bg-accent-muted',
    },
    {
      label: 'Total Venues',
      value: stats?.totalVenues ?? 0,
      icon: Building2,
      color: 'text-purple-400',
      bgColor: 'bg-purple-400/10',
    },
    {
      label: 'Total Revenue',
      value: stats?.totalRevenue ?? 0,
      icon: DollarSign,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-400/10',
      isCurrency: true,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-text-secondary text-sm mt-1">System overview and analytics</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => (
          <div key={card.label} className="glass-card glass-card-hover p-6">
            {isLoading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 w-24 bg-bg-tertiary rounded" />
                <div className="h-8 w-20 bg-bg-tertiary rounded" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-text-secondary">{card.label}</span>
                  <div className={`w-10 h-10 rounded-xl ${card.bgColor} flex items-center justify-center`}>
                    <card.icon className={`w-5 h-5 ${card.color}`} />
                  </div>
                </div>
                <p className="text-3xl font-bold">
                  {card.isCurrency ? `₹${card.value.toLocaleString()}` : card.value.toLocaleString()}
                </p>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Management Section */}
      <div className="mt-10">
        <div className="flex items-center gap-2 mb-6">
          <Shield className="w-5 h-5 text-accent" />
          <h2 className="text-lg font-semibold">Management</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'User Management',
              description: 'Manage users, roles & verification',
              href: '/admin/users',
              icon: Users,
              color: 'text-blue-400',
              bgColor: 'bg-blue-400/10',
            },
            {
              label: 'Review Moderation',
              description: 'Approve or hide flagged reviews',
              href: '/admin/reviews',
              icon: MessageSquare,
              color: 'text-yellow-400',
              bgColor: 'bg-yellow-400/10',
            },
            {
              label: 'Audit Logs',
              description: 'System activity & change history',
              href: '/admin/audit-logs',
              icon: ScrollText,
              color: 'text-purple-400',
              bgColor: 'bg-purple-400/10',
            },
            {
              label: 'Webhooks',
              description: 'Payment webhook logs & retries',
              href: '/admin/webhooks',
              icon: Webhook,
              color: 'text-emerald-400',
              bgColor: 'bg-emerald-400/10',
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="glass-card p-5 group hover:border-accent/30 transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl ${item.bgColor} flex items-center justify-center`}>
                  <item.icon className={`w-5 h-5 ${item.color}`} />
                </div>
                <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-accent transition-colors" />
              </div>
              <p className="font-medium text-text-primary">{item.label}</p>
              <p className="text-xs text-text-muted mt-1">{item.description}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Placeholder sections */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
          <div className="text-center py-12">
            <Calendar className="w-10 h-10 text-text-muted mx-auto mb-2" />
            <p className="text-text-muted text-sm">Activity feed unavailable</p>
            <p className="text-text-muted text-xs mt-1">Date range filter not implemented</p>
          </div>
        </div>
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold mb-4">Revenue Trend</h2>
          <div className="text-center py-12">
            <DollarSign className="w-10 h-10 text-text-muted mx-auto mb-2" />
            <p className="text-text-muted text-sm">Revenue chart unavailable</p>
            <p className="text-text-muted text-xs mt-1">Uses hardcoded data</p>
          </div>
        </div>
      </div>
    </div>
  );
}
