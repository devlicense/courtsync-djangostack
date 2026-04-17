// ============================================
// CourtSync TypeScript Interfaces
// ============================================

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: 'player' | 'owner' | 'admin';
  avatar: string;
  isVerified: boolean;
  onboardingComplete: boolean;
  preferences: {
    notifications: boolean;
    emailUpdates: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Venue {
  _id: string;
  name: string;
  description: string;
  owner: User | string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
  };
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  phone: string;
  email: string;
  photos: string[];
  amenities: string[];
  operatingHours: {
    open: string;
    close: string;
  };
  basePrice: number;
  isActive: boolean;
  isUnderMaintenance: boolean;
  avgRating: number;
  totalReviews: number;
  totalBookings: number;
  createdAt: string;
  updatedAt: string;
}

export interface Court {
  _id: string;
  venue: string;
  name: string;
  type: 'singles' | 'doubles' | 'multi';
  surface: 'wooden' | 'synthetic' | 'cement' | 'mat';
  isActive: boolean;
  createdAt: string;
}

export interface Slot {
  _id: string;
  court: string | Court;
  venue: string;
  date: string;
  startTime: string;
  endTime: string;
  price: number;
  basePrice: number;
  status: 'available' | 'locked' | 'booked' | 'maintenance';
  lockedBy: string | null;
  lockedAt: string | null;
  lockExpiresAt: string | null;
}

export interface Booking {
  _id: string;
  user: User | string;
  venue: Venue | string;
  court: Court | string;
  slot: Slot | string;
  status: 'pending' | 'locked' | 'confirmed' | 'completed' | 'cancelled';
  totalAmount: number;
  paymentStatus: 'pending' | 'paid' | 'refunded' | 'partially_refunded' | 'failed';
  bookingDate: string;
  startTime: string;
  endTime: string;
  isRecurring: boolean;
  recurringWeeks: number;
  recurringDay: number | null;
  parentBooking: string | null;
  cancellationReason: string;
  refundAmount: number;
  refundPercentage: number;
  players: User[] | string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  _id: string;
  booking: string;
  user: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  method: 'card' | 'upi' | 'wallet' | 'net_banking';
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
  refundId: string;
  refundAmount: number;
  createdAt: string;
}

export interface SplitPayment {
  _id: string;
  booking: Booking | string;
  initiator: User | string;
  totalAmount: number;
  splitCount: number;
  perPersonAmount: number;
  participants: {
    user: User | string;
    email: string;
    status: 'pending' | 'paid' | 'declined' | 'expired';
    paidAt?: string;
    paymentId?: string;
  }[];
  status: 'pending' | 'partially_paid' | 'completed' | 'expired' | 'cancelled';
  expiresAt: string;
  createdAt: string;
}

export interface Review {
  _id: string;
  user: User | string;
  venue: Venue | string;
  booking: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  isFlagged: boolean;
  flaggedBy: string | null;
  flagReason: string;
  moderatedBy: string | null;
  moderationNote: string;
  createdAt: string;
}

export interface Notification {
  _id: string;
  user: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface MockEmail {
  _id: string;
  to: string;
  from: string;
  subject: string;
  body: string;
  type: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface Holiday {
  _id: string;
  name: string;
  date: string;
  multiplier: number;
  isActive: boolean;
}

// === API Response Types ===
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    [key: string]: T[];
  } & {
    pagination: Pagination;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages?: number;
}

// === Form Types ===
export interface LoginForm {
  email: string;
  password: string;
}

export interface SignupForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: 'player' | 'owner';
}

export interface BookingForm {
  slotId: string;
  venueId: string;
  courtId: string;
  notes?: string;
}

export interface ReviewForm {
  venueId: string;
  bookingId?: string;
  rating: number;
  comment: string;
}

// === Dashboard Stats ===
export interface BookingStats {
  upcoming: number;
  total: number;
  completed: number;
}

export interface AdminStats {
  totalUsers: number;
  totalBookings: number;
  totalVenues: number;
  totalRevenue: number;
}

export interface RevenueDataPoint {
  _id: string;
  total: number;
  count: number;
}

export interface PeakHour {
  _id: string;
  count: number;
}

export interface TopVenue {
  _id: string;
  bookingCount: number;
  revenue: number;
  venue: Venue;
}
