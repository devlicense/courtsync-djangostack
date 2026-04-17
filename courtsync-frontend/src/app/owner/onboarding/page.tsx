'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import {
  Building2,
  MapPin,
  LayoutGrid,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Loader2,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { AMENITY_LABELS } from '@/lib/constants';

// Venue and courts are created in separate API calls. If step 4 (complete) fails,
// the venue and courts become orphaned records with no owner linkage.

interface CourtInput {
  name: string;
  type: 'singles' | 'doubles' | 'multi';
  surface: 'wooden' | 'synthetic' | 'cement' | 'mat';
}

// Each option is { value: enum key sent to backend, label: display text }
// The backend Venue model only accepts the enum values defined here.
const AMENITIES_OPTIONS = Object.entries(AMENITY_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export default function OwnerOnboardingPage() {
  const router = useRouter();
  const { setUser, user } = useAuthStore();
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');

  // Step 1: Venue info
  const [venueName, setVenueName] = useState('');
  const [description, setDescription] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [basePrice, setBasePrice] = useState('');

  // Step 2: Location & amenities
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [openTime, setOpenTime] = useState('06:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [amenities, setAmenities] = useState<string[]>([]);

  // Step 3: Courts
  const [courts, setCourts] = useState<CourtInput[]>([
    { name: 'Court 1', type: 'doubles', surface: 'synthetic' },
  ]);

  // Venue ID from step 1 response
  const [venueId, setVenueId] = useState('');

  const createVenue = useMutation({
    mutationFn: async () => {
      const res = await api.post('/onboarding/venue', {
        name: venueName,
        description,
        address: { street, city, state, zipCode },
        location: {
          type: 'Point',
          coordinates: [parseFloat(longitude) || 0, parseFloat(latitude) || 0],
        },
        phone,
        email,
        operatingHours: { open: openTime, close: closeTime },
        amenities,
        basePrice: parseFloat(basePrice) || 0,
      });
      // Backend returns { success: true, data: { venue } } — unwrap the venue object
      return res.data.data.venue;
    },
    onSuccess: (venue) => {
      setVenueId(venue._id);
      setStep(3);
      setError('');
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Failed to create venue');
    },
  });

  const createCourts = useMutation({
    mutationFn: async () => {
      const res = await api.post('/onboarding/courts', {
        venueId,
        courts,
      });
      return res.data.data;
    },
    onSuccess: () => {
      setStep(4);
      setError('');
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Failed to create courts');
    },
  });

  const completeOnboarding = useMutation({
    mutationFn: async () => {
      const res = await api.post('/onboarding/complete', { venueId });
      return res.data.data;
    },
    onSuccess: (data) => {
      if (user) {
        setUser({ ...user, onboardingComplete: true });
      }
      router.push('/owner/dashboard');
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Failed to complete onboarding');
    },
  });

  const toggleAmenity = (amenity: string) => {
    setAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const addCourt = () => {
    setCourts((prev) => [
      ...prev,
      { name: `Court ${prev.length + 1}`, type: 'doubles', surface: 'synthetic' },
    ]);
  };

  const removeCourt = (index: number) => {
    if (courts.length > 1) {
      setCourts((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const updateCourt = (index: number, field: keyof CourtInput, value: string) => {
    setCourts((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c))
    );
  };

  const steps = [
    { num: 1, label: 'Venue Info', icon: Building2 },
    { num: 2, label: 'Location', icon: MapPin },
    { num: 3, label: 'Courts', icon: LayoutGrid },
    { num: 4, label: 'Complete', icon: CheckCircle },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold">Set Up Your Venue</h1>
        <p className="text-text-secondary text-sm mt-1">Complete the steps below to start receiving bookings</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center justify-center gap-2 mb-10">
        {steps.map((s, i) => (
          <div key={s.num} className="flex items-center">
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                step >= s.num
                  ? 'bg-accent text-white'
                  : 'bg-bg-tertiary text-text-muted border border-border'
              }`}
            >
              <s.icon className="w-4 h-4" />
              <span className="hidden sm:inline">{s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`w-8 h-0.5 mx-1 ${
                  step > s.num ? 'bg-accent' : 'bg-border'
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-6 p-3 rounded-lg bg-red-400/10 border border-red-400/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Step 1: Venue Info */}
      {step === 1 && (
        <div className="glass-card p-8 animate-slide-up">
          <h2 className="text-lg font-semibold mb-6">Venue Information</h2>
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Venue Name</label>
              <input
                type="text"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                placeholder="e.g., Smash Arena Badminton"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors resize-none"
                placeholder="Tell players about your venue..."
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Street</label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  placeholder="123 Main St"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  placeholder="Mumbai"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">State</label>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  placeholder="Maharashtra"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">ZIP Code</label>
                <input
                  type="text"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  placeholder="400001"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Base Price (₹/hour)</label>
              <input
                type="number"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                placeholder="500"
                min="0"
              />
            </div>
            <button
              onClick={() => setStep(2)}
              className="w-full py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              Next <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Location & Amenities */}
      {step === 2 && (
        <div className="glass-card p-8 animate-slide-up">
          <h2 className="text-lg font-semibold mb-6">Location & Amenities</h2>
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  placeholder="19.0760"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  placeholder="72.8777"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  placeholder="+91 9876543210"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  placeholder="venue@example.com"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Opening Time</label>
                <input
                  type="time"
                  value={openTime}
                  onChange={(e) => setOpenTime(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Closing Time</label>
                <input
                  type="time"
                  value={closeTime}
                  onChange={(e) => setCloseTime(e.target.value)}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-3">Amenities</label>
              <div className="flex flex-wrap gap-2">
                {AMENITIES_OPTIONS.map((amenity) => (
                  <button
                    key={amenity.value}
                    type="button"
                    onClick={() => toggleAmenity(amenity.value)}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      amenities.includes(amenity.value)
                        ? 'bg-accent text-white border-accent'
                        : 'bg-bg-tertiary text-text-secondary border-border hover:border-accent'
                    }`}
                  >
                    {amenity.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="px-5 py-2.5 border border-border rounded-lg text-text-secondary hover:bg-bg-tertiary transition-colors flex items-center gap-2 text-sm"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={() => createVenue.mutate()}
                disabled={createVenue.isPending}
                className="flex-1 py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {createVenue.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Create Venue & Continue <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Add Courts */}
      {step === 3 && (
        <div className="glass-card p-8 animate-slide-up">
          <h2 className="text-lg font-semibold mb-6">Add Courts</h2>
          <div className="space-y-4 mb-6">
            {courts.map((court, index) => (
              <div
                key={index}
                className="p-4 rounded-lg bg-bg-tertiary border border-border space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-text-primary">Court {index + 1}</span>
                  {courts.length > 1 && (
                    <button
                      onClick={() => removeCourt(index)}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-400/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={court.name}
                    onChange={(e) => updateCourt(index, 'name', e.target.value)}
                    className="px-3 py-2 bg-bg-secondary border border-border rounded-lg text-text-primary text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                    placeholder="Court name"
                  />
                  <select
                    value={court.type}
                    onChange={(e) => updateCourt(index, 'type', e.target.value)}
                    className="px-3 py-2 bg-bg-secondary border border-border rounded-lg text-text-primary text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  >
                    <option value="singles">Singles</option>
                    <option value="doubles">Doubles</option>
                    <option value="multi">Multi</option>
                  </select>
                  <select
                    value={court.surface}
                    onChange={(e) => updateCourt(index, 'surface', e.target.value)}
                    className="px-3 py-2 bg-bg-secondary border border-border rounded-lg text-text-primary text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  >
                    <option value="wooden">Wooden</option>
                    <option value="synthetic">Synthetic</option>
                    <option value="cement">Cement</option>
                    <option value="mat">Mat</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addCourt}
            className="w-full py-2.5 border border-dashed border-border rounded-lg text-text-secondary hover:border-accent hover:text-accent transition-colors flex items-center justify-center gap-2 text-sm mb-6"
          >
            <Plus className="w-4 h-4" /> Add Another Court
          </button>
          <div className="flex gap-3">
            <button
              onClick={() => setStep(2)}
              className="px-5 py-2.5 border border-border rounded-lg text-text-secondary hover:bg-bg-tertiary transition-colors flex items-center gap-2 text-sm"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={() => createCourts.mutate()}
              disabled={createCourts.isPending}
              className="flex-1 py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {createCourts.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Save Courts & Continue <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Complete */}
      {step === 4 && (
        <div className="glass-card p-8 text-center animate-slide-up">
          <div className="w-16 h-16 rounded-full bg-emerald-400/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-xl font-bold mb-2">Almost There!</h2>
          <p className="text-text-secondary text-sm mb-8 max-w-md mx-auto">
            Your venue and courts have been created. Click below to complete onboarding and start receiving bookings.
          </p>
          <button
            onClick={() => completeOnboarding.mutate()}
            disabled={completeOnboarding.isPending}
            className="inline-flex items-center gap-2 px-8 py-3 bg-accent hover:bg-accent-hover text-white font-semibold rounded-xl transition-all neon-glow disabled:opacity-50"
          >
            {completeOnboarding.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <CheckCircle className="w-5 h-5" /> Complete Setup
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
