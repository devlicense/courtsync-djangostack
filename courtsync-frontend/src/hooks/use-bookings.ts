'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { BookingForm } from '@/types';
import { toast } from 'sonner';

export function useBookings(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['bookings', params],
    queryFn: async () => {
      const res = await api.get('/bookings', { params });
      return res.data.data.bookings;
    }
  });
}

export function useBooking(id: string) {
  return useQuery({
    queryKey: ['bookings', id],
    queryFn: async () => {
      const res = await api.get(`/bookings/${id}`);
      return res.data.data.booking;
    },
    enabled: !!id
  });
}

export function useCreateBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: BookingForm) => {
      const res = await api.post('/bookings', data);
      return res.data.data.booking;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('Booking created!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Booking failed');
    }
  });
}

export function useCancelBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) => {
      const res = await api.post(`/bookings/${id}/cancel`, { reason });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('Booking cancelled');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Cancellation failed');
    }
  });
}

export function useCreatePayment() {
  return useMutation({
    mutationFn: async ({ bookingId, method }: { bookingId: string; method: string }) => {
      const res = await api.post('/payments/create-order', { bookingId, method });
      return res.data.data;
    }
  });
}

export function useVerifyPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      gateway_order_id: string;
      gateway_payment_id: string;
      gateway_signature: string;
    }) => {
      const res = await api.post('/payments/verify', data);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('Payment verified!');
    }
  });
}

export function useBookingStats() {
  return useQuery({
    queryKey: ['bookings', 'stats'],
    queryFn: async () => {
      const res = await api.get('/users/bookings/stats');
      return res.data.data;
    }
  });
}

export function useRecurringBooking() {
  return useMutation({
    mutationFn: async (data: { slotId: string; weeks: number; dayOfWeek: number }) => {
      const res = await api.post('/bookings/recurring', data);
      return res.data.data;
    },
    onSuccess: (data) => {
      toast.success(`Created ${data.count} recurring bookings`);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Recurring booking failed');
    }
  });
}
