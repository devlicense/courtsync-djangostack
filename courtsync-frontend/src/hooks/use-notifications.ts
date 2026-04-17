'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useNotificationStore } from '@/stores/notification-store';
import { useEffect } from 'react';

export function useNotifications(params?: Record<string, string>) {
  const { setUnreadCount } = useNotificationStore();

  const query = useQuery({
    queryKey: ['notifications', params],
    queryFn: async () => {
      const res = await api.get('/notifications', { params });
      return res.data.data;
    }
  });

  useEffect(() => {
    if (query.data?.unreadCount !== undefined) {
      setUnreadCount(query.data.unreadCount);
    }
  }, [query.data?.unreadCount, setUnreadCount]);

  return query;
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  const { decrementUnread } = useNotificationStore();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.put(`/notifications/${id}/read`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      decrementUnread();
    }
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();
  const { clearUnread } = useNotificationStore();

  return useMutation({
    mutationFn: async () => {
      const res = await api.put('/notifications/read-all');
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      clearUnread();
    }
  });
}
