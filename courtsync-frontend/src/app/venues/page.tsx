'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Search,
  SlidersHorizontal,
  Star,
  MapPin,
  ChevronDown,
  X,
  Loader2,
  Wifi,
  ParkingCircle,
  Droplets,
  Wind,
  Coffee,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useVenueStore } from '@/stores/venue-store';
import type { Venue } from '@/types';

const AMENITY_OPTIONS = [
  { value: 'parking', label: 'Parking', icon: ParkingCircle },
  { value: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { value: 'showers', label: 'Showers', icon: Droplets },
  { value: 'ac', label: 'Air Conditioning', icon: Wind },
  { value: 'cafeteria', label: 'Cafeteria', icon: Coffee },
];

const CITY_OPTIONS = [
  'All Cities',
  'Mumbai',
  'Delhi',
  'Bangalore',
  'Chennai',
  'Hyderabad',
  'Pune',
  'Kolkata',
];

const SORT_OPTIONS = [
  { value: '-avgRating', label: 'Highest Rated' },
  { value: 'basePrice', label: 'Price: Low to High' },
  { value: '-basePrice', label: 'Price: High to Low' },
  { value: '-createdAt', label: 'Newest First' },
];

export default function VenuesPage() {
  const { filters, setFilters, resetFilters } = useVenueStore();
  const [showFilters, setShowFilters] = useState(false);

  const [venues, setVenues] = useState<Venue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchVenues = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (filters.city) params.set('city', filters.city);
        if (filters.minPrice) params.set('minPrice', filters.minPrice);
        if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
        if (filters.amenities.length > 0) params.set('amenities', filters.amenities.join(','));
        if (filters.sort) params.set('sort', filters.sort);
        if (filters.search) params.set('search', filters.search);

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/venues?${params.toString()}`);
        const json = await res.json();
        setVenues(json.data?.venues || []);
      } catch (err) {
        setError('Failed to load venues. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchVenues();
  }, [filters]);

  // Filters are only stored in Zustand store, not reflected in the browser URL.
  // Navigating back or sharing the URL loses all filter state.

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters({ search: e.target.value });
  };

  const toggleAmenity = (amenity: string) => {
    const current = filters.amenities;
    if (current.includes(amenity)) {
      setFilters({ amenities: current.filter((a) => a !== amenity) });
    } else {
      setFilters({ amenities: [...current, amenity] });
    }
  };

  const activeFilterCount = [
    filters.city,
    filters.minPrice,
    filters.maxPrice,
    filters.amenities.length > 0,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen animate-fade-in">
      {/* Header */}
      <div className="bg-bg-secondary border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-3xl font-bold mb-2">
            Discover <span className="gradient-text">Venues</span>
          </h1>
          <p className="text-text-secondary">
            Find and book premium badminton courts near you.
          </p>

          {/* Search Bar */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
              <input
                type="text"
                placeholder="Search venues by name or area..."
                value={filters.search}
                onChange={handleSearchChange}
                className="w-full pl-12 pr-4 py-3 bg-bg-primary border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={cn(
                'inline-flex items-center gap-2 px-5 py-3 border rounded-xl font-medium transition-all',
                showFilters
                  ? 'border-accent bg-accent-muted text-accent'
                  : 'border-border text-text-secondary hover:border-accent hover:text-accent'
              )}
            >
              <SlidersHorizontal className="w-5 h-5" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-1 w-5 h-5 rounded-full bg-accent text-white text-xs flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filter Sidebar */}
          {showFilters && (
            <aside className="w-full lg:w-72 shrink-0 animate-slide-up">
              <div className="glass-card p-6 sticky top-24 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-text-primary">Filters</h3>
                  <button
                    onClick={resetFilters}
                    className="text-sm text-accent hover:underline"
                  >
                    Reset All
                  </button>
                </div>

                {/* City */}
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">
                    City
                  </label>
                  <div className="relative">
                    <select
                      value={filters.city}
                      onChange={(e) =>
                        setFilters({ city: e.target.value === 'All Cities' ? '' : e.target.value })
                      }
                      className="w-full appearance-none bg-bg-tertiary border border-border rounded-lg px-4 py-2.5 text-text-primary text-sm focus:outline-none focus:border-accent transition-colors"
                    >
                      {CITY_OPTIONS.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                  </div>
                </div>

                {/* Price Range */}
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">
                    Price Range (per hour)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.minPrice}
                      onChange={(e) => setFilters({ minPrice: e.target.value })}
                      className="flex-1 min-w-0 bg-bg-tertiary border border-border rounded-lg px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
                    />
                    <span className="text-text-muted text-sm shrink-0">to</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.maxPrice}
                      onChange={(e) => setFilters({ maxPrice: e.target.value })}
                      className="flex-1 min-w-0 bg-bg-tertiary border border-border rounded-lg px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
                    />
                  </div>
                </div>

                {/* Amenities */}
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">
                    Amenities
                  </label>
                  <div className="space-y-2">
                    {AMENITY_OPTIONS.map((amenity) => (
                      <button
                        key={amenity.value}
                        type="button"
                        onClick={() => toggleAmenity(amenity.value)}
                        className="flex items-center gap-3 cursor-pointer group w-full"
                      >
                        <div
                          className={cn(
                            'w-5 h-5 rounded border flex items-center justify-center transition-colors',
                            filters.amenities.includes(amenity.value)
                              ? 'bg-accent border-accent'
                              : 'border-border group-hover:border-accent/50'
                          )}
                        >
                          {filters.amenities.includes(amenity.value) && (
                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <amenity.icon className="w-4 h-4 text-text-muted" />
                        <span className="text-sm text-text-secondary">{amenity.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sort */}
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">
                    Sort By
                  </label>
                  <div className="relative">
                    <select
                      value={filters.sort}
                      onChange={(e) => setFilters({ sort: e.target.value })}
                      className="w-full appearance-none bg-bg-tertiary border border-border rounded-lg px-4 py-2.5 text-text-primary text-sm focus:outline-none focus:border-accent transition-colors"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                  </div>
                </div>
              </div>
            </aside>
          )}

          {/* Results */}
          <div className="flex-1">
            {/* Sort bar (when filters hidden) */}
            {!showFilters && (
              <div className="flex items-center justify-between mb-6">
                <p className="text-sm text-text-muted">
                  {isLoading ? 'Loading...' : `${venues.length} venues found`}
                </p>
                <div className="relative">
                  <select
                    value={filters.sort}
                    onChange={(e) => setFilters({ sort: e.target.value })}
                    className="appearance-none bg-bg-tertiary border border-border rounded-lg pl-4 pr-10 py-2 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                </div>
              </div>
            )}

            {/* Active filter pills */}
            {(filters.city || filters.amenities.length > 0) && (
              <div className="flex flex-wrap gap-2 mb-6">
                {filters.city && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-muted text-accent text-sm">
                    <MapPin className="w-3 h-3" />
                    {filters.city}
                    <button onClick={() => setFilters({ city: '' })}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {filters.amenities.map((a) => (
                  <span
                    key={a}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-muted text-accent text-sm"
                  >
                    {a}
                    <button onClick={() => toggleAmenity(a)}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Loading */}
            {isLoading && (
              <div className="flex flex-col items-center justify-center py-24">
                <Loader2 className="w-8 h-8 text-accent animate-spin mb-4" />
                <p className="text-text-muted">Loading venues...</p>
              </div>
            )}

            {/* Error */}
            {error && !isLoading && (
              <div className="glass-card p-8 text-center">
                <p className="text-red-400 mb-4">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-6 py-2 bg-accent text-white rounded-lg font-medium hover:bg-accent-hover transition-colors"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Empty */}
            {!isLoading && !error && venues.length === 0 && (
              <div className="glass-card p-12 text-center">
                <MapPin className="w-12 h-12 text-text-muted mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No venues found</h3>
                <p className="text-text-secondary text-sm mb-6">
                  Try adjusting your filters or search terms.
                </p>
                <button
                  onClick={resetFilters}
                  className="px-6 py-2 border border-accent text-accent rounded-lg font-medium hover:bg-accent-muted transition-colors"
                >
                  Clear Filters
                </button>
              </div>
            )}

            {!isLoading && !error && venues.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {venues.map((venue) => (
                  <VenueCard key={venue._id} venue={venue} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function VenueCard({ venue }: { venue: Venue }) {
  return (
    <Link href={`/venues/${venue._id}`} className="group block">
      <div
        style={{
          background: 'rgba(30, 30, 46, 0.7)',
          border: '1px solid rgba(148, 163, 184, 0.1)',
          borderRadius: '16px',
          overflow: 'hidden',
          transition: 'transform 0.2s, box-shadow 0.2s',
          cursor: 'pointer',
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)';
          (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 30px rgba(99,102,241,0.15)';
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)';
          (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
        }}
      >
        {/* Photo */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '192px',
            backgroundColor: '#1a1a2e',
          }}
        >
          {venue.photos?.[0] ? (
            <Image
              src={venue.photos[0]}
              alt={venue.name}
              fill
              style={{ objectFit: 'cover' }}
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            />
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: '#64748b',
              }}
            >
              <MapPin style={{ width: '32px', height: '32px' }} />
            </div>
          )}
          <div
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 10px',
              borderRadius: '9999px',
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(8px)',
              fontSize: '13px',
              color: '#fbbf24',
              fontWeight: 600,
            }}
          >
            <Star style={{ width: '14px', height: '14px', fill: '#fbbf24' }} />
            {venue.avgRating?.toFixed(1) || 'N/A'}
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '20px' }}>
          <h3
            style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f1f5f9',
              marginBottom: '6px',
              lineHeight: '1.3',
            }}
          >
            {venue.name}
          </h3>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              color: '#94a3b8',
              fontSize: '14px',
              marginBottom: '16px',
            }}
          >
            <MapPin style={{ width: '14px', height: '14px', flexShrink: 0 }} />
            {venue.address?.city}, {venue.address?.state}
          </div>

          {/* Amenities */}
          {venue.amenities && venue.amenities.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap' as const,
                gap: '6px',
                marginBottom: '16px',
              }}
            >
              {venue.amenities.slice(0, 3).map((amenity) => (
                <span
                  key={amenity}
                  style={{
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    background: 'rgba(99,102,241,0.1)',
                    color: '#818cf8',
                    fontSize: '12px',
                    fontWeight: 500,
                  }}
                >
                  {amenity}
                </span>
              ))}
              {venue.amenities.length > 3 && (
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    background: 'rgba(100,116,139,0.15)',
                    color: '#94a3b8',
                    fontSize: '12px',
                  }}
                >
                  +{venue.amenities.length - 3} more
                </span>
              )}
            </div>
          )}

          {/* Price */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '16px',
              borderTop: '1px solid rgba(148,163,184,0.1)',
            }}
          >
            <div>
              <span
                style={{ fontSize: '20px', fontWeight: 700, color: '#f1f5f9' }}
              >
                ₹{venue.basePrice}
              </span>
              <span style={{ fontSize: '13px', color: '#64748b', marginLeft: '4px' }}>
                /hour
              </span>
            </div>
            <span
              style={{
                padding: '6px 16px',
                borderRadius: '10px',
                background: 'rgba(99,102,241,0.15)',
                color: '#818cf8',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              Book Now
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
