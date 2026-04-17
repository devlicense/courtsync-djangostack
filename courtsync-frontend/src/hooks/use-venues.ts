'use client';

import { useQuery, useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import type { Venue } from '@/types';

export function useVenues(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['venues', params],
    queryFn: async () => {
      const res = await api.get('/venues', { params });
      return res.data.data.venues;
    }
  });
}

export function useVenue(id: string) {
  return useQuery({
    queryKey: ['venues', id],
    queryFn: async () => {
      const res = await api.get(`/venues/${id}`);
      const { venue, reviews, courts } = res.data.data;
      return { ...venue, reviews, courts };
    },
    enabled: !!id
  });
}

export function useSearchVenues(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['search', 'venues', params],
    queryFn: async () => {
      const res = await api.get('/search/venues', { params });
      return res.data.data.venues;
    },
    enabled: !!params?.q || !!params?.city
  });
}

export function useVenueSlots(venueId: string, startDate: string, endDate?: string) {
  return useQuery({
    queryKey: ['slots', 'venue', venueId, startDate, endDate],
    queryFn: async () => {
      const res = await api.get(`/slots/venue/${venueId}`, {
        params: { startDate, endDate }
      });
      return res.data.data.slots;
    },
    enabled: !!venueId && !!startDate
  });
}

export function useCourtSlots(courtId: string, date: string) {
  return useQuery({
    queryKey: ['slots', 'court', courtId, date],
    queryFn: async () => {
      const res = await api.get(`/slots/court/${courtId}`, {
        params: { date }
      });
      return res.data.data.slots;
    },
    enabled: !!courtId && !!date
  });
}

export function useLockSlot() {
  return useMutation({
    mutationFn: async (slotId: string) => {
      const res = await api.post(`/slots/${slotId}/lock`);
      return res.data.data;
    }
  });
}
