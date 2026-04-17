export const AMENITY_LABELS: Record<string, string> = {
  parking: 'Parking',
  washroom: 'Washroom',
  cafeteria: 'Cafeteria',
  wifi: 'Wi-Fi',
  water: 'Water',
  first_aid: 'First Aid',
  coaching: 'Coaching',
  equipment_rental: 'Equipment Rental',
  changing_room: 'Changing Room',
  locker: 'Locker',
  lighting: 'Lighting',
  air_conditioning: 'Air Conditioning'
};

export const AMENITY_ICONS: Record<string, string> = {
  parking: 'Car',
  washroom: 'Bath',
  cafeteria: 'Coffee',
  wifi: 'Wifi',
  water: 'Droplets',
  first_aid: 'Heart',
  coaching: 'GraduationCap',
  equipment_rental: 'Package',
  changing_room: 'Shirt',
  locker: 'Lock',
  lighting: 'Lightbulb',
  air_conditioning: 'Wind'
};

export const BOOKING_STATUS_COLORS: Record<string, string> = {
  pending: 'text-yellow-400 bg-yellow-400/10',
  locked: 'text-orange-400 bg-orange-400/10',
  confirmed: 'text-green-400 bg-green-400/10',
  completed: 'text-blue-400 bg-blue-400/10',
  cancelled: 'text-red-400 bg-red-400/10'
};

export const SLOT_STATUS_COLORS: Record<string, string> = {
  available: 'border-green-500/30 bg-green-500/10 text-green-400 hover:bg-green-500/20',
  locked: 'border-orange-500/30 bg-orange-500/10 text-orange-400 cursor-not-allowed',
  booked: 'border-red-500/30 bg-red-500/10 text-red-400 cursor-not-allowed',
  maintenance: 'border-gray-500/30 bg-gray-500/10 text-gray-400 cursor-not-allowed'
};

export const PAYMENT_METHODS = [
  { value: 'card', label: 'Credit/Debit Card' },
  { value: 'upi', label: 'UPI' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'net_banking', label: 'Net Banking' }
];

export const COURT_TYPES = [
  { value: 'singles', label: 'Singles' },
  { value: 'doubles', label: 'Doubles' },
  { value: 'multi', label: 'Multi-purpose' }
];

export const COURT_SURFACES = [
  { value: 'wooden', label: 'Wooden' },
  { value: 'synthetic', label: 'Synthetic' },
  { value: 'cement', label: 'Cement' },
  { value: 'mat', label: 'Mat' }
];
