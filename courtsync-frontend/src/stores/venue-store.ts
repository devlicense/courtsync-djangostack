'use client';

import { create } from 'zustand';

interface VenueFilters {
  city: string;
  minPrice: string;
  maxPrice: string;
  amenities: string[];
  sort: string;
  search: string;
}

interface VenueState {
  filters: VenueFilters;
  setFilters: (filters: Partial<VenueFilters>) => void;
  resetFilters: () => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  viewMode: 'grid' | 'list' | 'map';
  setViewMode: (mode: 'grid' | 'list' | 'map') => void;
}

const defaultFilters: VenueFilters = {
  city: '',
  minPrice: '',
  maxPrice: '',
  amenities: [],
  sort: '-avgRating',
  search: ''
};

export const useVenueStore = create<VenueState>((set) => ({
  filters: { ...defaultFilters },
  setFilters: (newFilters) =>
    set((state) => ({ filters: { ...state.filters, ...newFilters } })),
  resetFilters: () => set({ filters: { ...defaultFilters } }),
  selectedDate: new Date().toISOString().split('T')[0],
  setSelectedDate: (selectedDate) => set({ selectedDate }),
  viewMode: 'grid',
  setViewMode: (viewMode) => set({ viewMode })
}));
