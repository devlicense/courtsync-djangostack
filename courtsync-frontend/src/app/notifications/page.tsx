'use client';

import { Bell, BellOff, Check, CheckCheck, Loader2 } from 'lucide-react';
import { useNotifications, useMarkRead, useMarkAllRead } from '@/hooks/use-notifications';
import type { Notification } from '@/types';

export default function NotificationsPage() {
  const { data, isLoading } = useNotifications();
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();

  const notifications: Notification[] = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-text-secondary text-sm mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-bg-tertiary border border-border text-sm text-text-secondary hover:border-accent hover:text-accent transition-colors disabled:opacity-50"
          >
            {markAllRead.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCheck className="w-4 h-4" />
            )}
            Mark all as read
          </button>
        )}
      </div>

      <div className="glass-card overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse flex items-start gap-4 p-4 rounded-lg bg-bg-tertiary">
                <div className="w-10 h-10 rounded-lg bg-bg-elevated" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 bg-bg-elevated rounded" />
                  <div className="h-3 w-64 bg-bg-elevated rounded" />
                  <div className="h-3 w-20 bg-bg-elevated rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length > 0 ? (
          <div className="divide-y divide-border">
            {notifications.map((notification: Notification) => (
              <div
                key={notification._id}
                className={`flex items-start gap-4 p-5 transition-colors ${
                  !notification.isRead ? 'bg-accent/5' : 'hover:bg-bg-tertiary'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    !notification.isRead ? 'bg-accent-muted' : 'bg-bg-tertiary'
                  }`}
                >
                  <Bell
                    className={`w-5 h-5 ${
                      !notification.isRead ? 'text-accent' : 'text-text-muted'
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          !notification.isRead ? 'text-text-primary' : 'text-text-secondary'
                        }`}
                      >
                        {notification.title}
                      </p>
                      <p className="text-sm text-text-muted mt-1 leading-relaxed">
                        {notification.message}
                      </p>
                      <p className="text-xs text-text-muted mt-2">
                        {new Date(notification.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {!notification.isRead && (
                      <button
                        onClick={() => markRead.mutate(notification._id)}
                        disabled={markRead.isPending}
                        className="flex-shrink-0 p-2 rounded-lg hover:bg-bg-tertiary text-text-muted hover:text-accent transition-colors"
                        title="Mark as read"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                {!notification.isRead && (
                  <div className="w-2 h-2 rounded-full bg-accent flex-shrink-0 mt-2" />
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <BellOff className="w-12 h-12 text-text-muted mx-auto mb-3" />
            <p className="text-text-secondary text-sm">No notifications</p>
            <p className="text-text-muted text-xs mt-1">
              You&apos;ll be notified about bookings, payments, and updates
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
