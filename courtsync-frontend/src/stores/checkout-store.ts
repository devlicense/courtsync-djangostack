'use client';

import { create } from 'zustand';
import type { Slot, Venue, Court } from '@/types';

interface CheckoutState {
  selectedSlot: Slot | null;
  venue: Venue | null;
  court: Court | null;
  step: number;
  paymentMethod: string;
  lockExpiresAt: string | null;
  isRecurring: boolean;
  recurringWeeks: number;
  recurringDay: number | null;
  splitPayment: boolean;
  splitParticipants: { email: string; userId?: string }[];

  setSelectedSlot: (slot: Slot | null) => void;
  setVenue: (venue: Venue | null) => void;
  setCourt: (court: Court | null) => void;
  setStep: (step: number) => void;
  setPaymentMethod: (method: string) => void;
  setLockExpiresAt: (time: string | null) => void;
  setRecurring: (isRecurring: boolean, weeks?: number, day?: number | null) => void;
  setSplitPayment: (split: boolean) => void;
  setSplitParticipants: (participants: { email: string; userId?: string }[]) => void;
  reset: () => void;
}

export const useCheckoutStore = create<CheckoutState>((set) => ({
  selectedSlot: null,
  venue: null,
  court: null,
  step: 1,
  paymentMethod: 'card',
  lockExpiresAt: null,
  isRecurring: false,
  recurringWeeks: 0,
  recurringDay: null,
  splitPayment: false,
  splitParticipants: [],

  setSelectedSlot: (selectedSlot) => set({ selectedSlot }),
  setVenue: (venue) => set({ venue }),
  setCourt: (court) => set({ court }),
  setStep: (step) => set({ step }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setLockExpiresAt: (lockExpiresAt) => set({ lockExpiresAt }),
  setRecurring: (isRecurring, recurringWeeks = 0, recurringDay = null) =>
    set({ isRecurring, recurringWeeks, recurringDay }),
  setSplitPayment: (splitPayment) => set({ splitPayment }),
  setSplitParticipants: (splitParticipants) => set({ splitParticipants }),

  reset: () => set({
    selectedSlot: null,
    venue: null,
    court: null,
    step: 1,
    paymentMethod: 'card',
    lockExpiresAt: null,
    isRecurring: false,
    recurringWeeks: 0,
    recurringDay: null,
    splitPayment: false,
    splitParticipants: []
  })
}));
