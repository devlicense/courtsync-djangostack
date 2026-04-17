'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Mail, Search, Filter, ChevronDown, ChevronUp, Inbox } from 'lucide-react';
import api from '@/lib/api';
import type { ApiResponse, MockEmail } from '@/types';

export default function MockEmailsPage() {
  const [filterEmail, setFilterEmail] = useState('');
  const [filterType, setFilterType] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: emails, isLoading } = useQuery({
    queryKey: ['mockEmails', filterEmail, filterType],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filterEmail) params.set('to', filterEmail);
      if (filterType) params.set('type', filterType);
      const query = params.toString();
      const res = await api.get<ApiResponse<MockEmail[]>>(`/mock/emails${query ? `?${query}` : ''}`);
      return res.data.data.emails;
    },
  });

  const emailTypes = [
    'verification',
    'welcome',
    'booking_confirmation',
    'booking_cancellation',
    'password_reset',
    'payment_receipt',
    'split_payment_invite',
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Mock Email Dashboard</h1>
        <p className="text-text-secondary text-sm mt-1">View all emails sent by the system</p>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={filterEmail}
              onChange={(e) => setFilterEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors text-sm"
              placeholder="Filter by email address..."
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="pl-10 pr-8 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors appearance-none min-w-[200px]"
            >
              <option value="">All Types</option>
              {emailTypes.map((type) => (
                <option key={type} value={type}>
                  {type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Email List */}
      <div className="space-y-3">
        {isLoading ? (
          [...Array(5)].map((_, i) => (
            <div key={i} className="glass-card p-5 animate-pulse">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-bg-tertiary" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 bg-bg-tertiary rounded" />
                  <div className="h-3 w-64 bg-bg-tertiary rounded" />
                  <div className="h-3 w-32 bg-bg-tertiary rounded" />
                </div>
              </div>
            </div>
          ))
        ) : emails && emails.length > 0 ? (
          emails.map((email) => (
            <div key={email._id} className="glass-card overflow-hidden">
              <button
                onClick={() => setExpandedId(expandedId === email._id ? null : email._id)}
                className="w-full p-5 text-left hover:bg-bg-tertiary/50 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-accent-muted flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-text-primary truncate">
                        {email.subject}
                      </p>
                      {expandedId === email._id ? (
                        <ChevronUp className="w-4 h-4 text-text-muted flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-text-muted flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <p className="text-xs text-text-muted">To: {email.to}</p>
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-bg-tertiary text-text-secondary capitalize">
                        {email.type.replace(/_/g, ' ')}
                      </span>
                      <p className="text-xs text-text-muted">
                        {new Date(email.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              </button>
              {expandedId === email._id && (
                <div className="px-5 pb-5 pt-0 border-t border-border animate-slide-up">
                  <div className="mt-4 p-4 rounded-lg bg-bg-tertiary text-sm text-text-secondary leading-relaxed">
                    <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                      <div>
                        <span className="text-text-muted">From:</span> {email.from}
                      </div>
                      <div>
                        <span className="text-text-muted">To:</span> {email.to}
                      </div>
                    </div>
                    <div
                      className="prose prose-sm prose-invert max-w-none"
                      dangerouslySetInnerHTML={{ __html: email.body }}
                    />
                  </div>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="glass-card p-12 text-center">
            <Inbox className="w-12 h-12 text-text-muted mx-auto mb-3" />
            <p className="text-text-secondary text-sm">No emails found</p>
            <p className="text-text-muted text-xs mt-1">
              {filterEmail || filterType
                ? 'Try adjusting your filters'
                : 'Emails will appear here as the system sends them'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
