'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Search,
  MapPin,
  Star,
  Grid3X3,
  List,
  Loader2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSearchVenues } from '@/hooks/use-venues';
import { useVenueStore } from '@/stores/venue-store';
import type { Venue } from '@/types';

export default function SearchPage() {
  const { viewMode, setViewMode } = useVenueStore();
  const [keyword, setKeyword] = useState('');
  const [city, setCity] = useState('');
  const [searchParams, setSearchParams] = useState<Record<string, string>>({});
  const [allResults, setAllResults] = useState<Venue[]>([]);
  const [page, setPage] = useState(1);
  const loaderRef = useRef<HTMLDivElement>(null);

  const { data: searchResults, isLoading, isFetching } = useSearchVenues(
    Object.keys(searchParams).length > 0 ? { ...searchParams, page: String(page) } : undefined
  );

  const handleSearch = () => {
    const params: Record<string, string> = {};
    if (keyword.trim()) params.q = keyword.trim();
    if (city.trim()) params.city = city.trim();
    setSearchParams(params);
    setPage(1);
    setAllResults([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  useEffect(() => {
    if (searchResults && searchResults.length > 0) {
      setAllResults((prev) => [...prev, ...searchResults]);
    }
  }, [searchResults]);

  // Infinite scroll observer
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const target = entries[0];
      if (target.isIntersecting && !isFetching && searchResults && searchResults.length > 0) {
        setPage((prev) => prev + 1);
      }
    },
    [isFetching, searchResults]
  );

  useEffect(() => {
    const observer = new IntersectionObserver(handleObserver, {
      root: null,
      rootMargin: '200px',
      threshold: 0,
    });
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [handleObserver]);

  const displayedResults = allResults.length > 0 ? allResults : searchResults || [];
  const hasSearched = Object.keys(searchParams).length > 0;
  const currentViewMode = viewMode === 'map' ? 'grid' : viewMode;

  return (
    <div className="min-h-screen animate-fade-in">
      {/* Search Header */}
      <div className="bg-bg-secondary border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-3xl font-bold mb-2">
            <span className="gradient-text">Search</span> Venues
          </h1>
          <p className="text-text-secondary mb-6">
            Find the perfect badminton court by keyword or city.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            {/* Keyword input */}
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
              <input
                type="text"
                placeholder="Search by name, keyword..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full pl-12 pr-4 py-3 bg-bg-primary border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
              />
            </div>

            {/* City input */}
            <div className="relative sm:w-56">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
              <input
                type="text"
                placeholder="City..."
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full pl-12 pr-4 py-3 bg-bg-primary border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
              />
            </div>

            {/* Search button */}
            <button
              onClick={handleSearch}
              className="px-8 py-3 bg-accent hover:bg-accent-hover text-white font-semibold rounded-xl transition-all neon-glow hover:scale-[1.02] inline-flex items-center justify-center gap-2"
            >
              <Search className="w-5 h-5" />
              Search
            </button>
          </div>

          {/* Active search terms */}
          {hasSearched && (
            <div className="flex flex-wrap items-center gap-2 mt-4">
              <span className="text-sm text-text-muted">Searching:</span>
              {searchParams.q && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-muted text-accent text-sm">
                  &quot;{searchParams.q}&quot;
                  <button
                    onClick={() => {
                      setKeyword('');
                      const next = { ...searchParams };
                      delete next.q;
                      setSearchParams(next);
                      setAllResults([]);
                      setPage(1);
                    }}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {searchParams.city && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-muted text-accent text-sm">
                  <MapPin className="w-3 h-3" />
                  {searchParams.city}
                  <button
                    onClick={() => {
                      setCity('');
                      const next = { ...searchParams };
                      delete next.city;
                      setSearchParams(next);
                      setAllResults([]);
                      setPage(1);
                    }}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Toolbar */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm text-text-muted">
            {isLoading
              ? 'Searching...'
              : hasSearched
              ? `${displayedResults.length} result${displayedResults.length !== 1 ? 's' : ''} found`
              : 'Enter a search term to get started'}
          </p>

          <div className="flex items-center gap-1 bg-bg-tertiary rounded-lg p-1 border border-border">
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                'p-2 rounded-md transition-colors',
                currentViewMode === 'grid'
                  ? 'bg-accent text-white'
                  : 'text-text-muted hover:text-text-primary'
              )}
              title="Grid view"
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'p-2 rounded-md transition-colors',
                currentViewMode === 'list'
                  ? 'bg-accent text-white'
                  : 'text-text-muted hover:text-text-primary'
              )}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Initial state */}
        {!hasSearched && !isLoading && (
          <div className="glass-card p-16 text-center">
            <Search className="w-12 h-12 text-text-muted mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-text-primary mb-2">
              Search for Venues
            </h3>
            <p className="text-text-secondary text-sm max-w-md mx-auto">
              Use the search bar above to find badminton venues by name, keyword, or
              city. Results will appear here.
            </p>
          </div>
        )}

        {/* Loading initial */}
        {isLoading && displayedResults.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="w-8 h-8 text-accent animate-spin mb-4" />
            <p className="text-text-muted">Searching venues...</p>
          </div>
        )}

        {/* No results */}
        {hasSearched && !isLoading && displayedResults.length === 0 && (
          <div className="glass-card p-12 text-center">
            <MapPin className="w-12 h-12 text-text-muted mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No venues found</h3>
            <p className="text-text-secondary text-sm">
              Try different search terms or broaden your search.
            </p>
          </div>
        )}

        {/* Grid View */}
        {currentViewMode === 'grid' && displayedResults.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {displayedResults.map((venue: Venue, index: number) => (
              <SearchVenueCard key={`${venue._id}-${index}`} venue={venue} />
            ))}
          </div>
        )}

        {/* List View */}
        {currentViewMode === 'list' && displayedResults.length > 0 && (
          <div className="space-y-4">
            {displayedResults.map((venue: Venue, index: number) => (
              <SearchVenueListItem key={`${venue._id}-${index}`} venue={venue} />
            ))}
          </div>
        )}

        {/* Infinite scroll sentinel */}
        <div ref={loaderRef} className="py-8 flex justify-center">
          {isFetching && displayedResults.length > 0 && (
            <div className="flex items-center gap-3 text-text-muted">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-sm">Loading more...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================
// Search Venue Card (Grid)
// ============================================

function SearchVenueCard({ venue }: { venue: Venue }) {
  return (
    <Link href={`/venues/${venue._id}`} className="group block">
      <div className="glass-card glass-card-hover overflow-hidden">
        {/* Photo */}
        <div className="relative w-full h-48 bg-bg-tertiary">
          {venue.photos?.[0] ? (
            <Image
              src={venue.photos[0]}
              alt={venue.name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-text-muted">
              <MapPin className="w-8 h-8" />
            </div>
          )}
          <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-sm text-xs text-yellow-400 font-semibold">
            <Star className="w-3.5 h-3.5 fill-yellow-400" />
            {venue.avgRating?.toFixed(1) || 'N/A'}
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          <h3 className="text-lg font-semibold text-text-primary mb-1 group-hover:text-accent transition-colors line-clamp-1">
            {venue.name}
          </h3>
          <div className="flex items-center gap-1.5 text-text-secondary text-sm mb-3">
            <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="line-clamp-1">
              {venue.address?.city}, {venue.address?.state}
            </span>
          </div>

          {/* Amenities */}
          {venue.amenities && venue.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {venue.amenities.slice(0, 3).map((amenity) => (
                <span
                  key={amenity}
                  className="px-2 py-0.5 rounded-full bg-accent-muted text-accent text-xs"
                >
                  {amenity}
                </span>
              ))}
              {venue.amenities.length > 3 && (
                <span className="px-2 py-0.5 rounded-full bg-bg-tertiary text-text-muted text-xs">
                  +{venue.amenities.length - 3}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-border">
            <div>
              <span className="text-xl font-bold text-text-primary">
                ₹{venue.basePrice}
              </span>
              <span className="text-text-muted text-xs ml-1">/hr</span>
            </div>
            <span className="text-xs text-text-muted">
              {venue.totalReviews} reviews
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

// ============================================
// Search Venue List Item
// ============================================

function SearchVenueListItem({ venue }: { venue: Venue }) {
  return (
    <Link href={`/venues/${venue._id}`} className="group block">
      <div className="glass-card glass-card-hover flex flex-col sm:flex-row overflow-hidden">
        {/* Photo */}
        <div className="relative w-full sm:w-56 h-48 sm:h-auto bg-bg-tertiary shrink-0">
          {venue.photos?.[0] ? (
            <Image
              src={venue.photos[0]}
              alt={venue.name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="224px"
            />
          ) : (
            <div className="flex items-center justify-center h-full min-h-[10rem] text-text-muted">
              <MapPin className="w-8 h-8" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-lg font-semibold text-text-primary group-hover:text-accent transition-colors">
                {venue.name}
              </h3>
              <div className="flex items-center gap-1 shrink-0">
                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                <span className="font-semibold text-text-primary text-sm">
                  {venue.avgRating?.toFixed(1) || 'N/A'}
                </span>
                <span className="text-text-muted text-xs">
                  ({venue.totalReviews})
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-text-secondary text-sm mt-1">
              <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
              {venue.address?.street}, {venue.address?.city},{' '}
              {venue.address?.state}
            </div>
            {venue.description && (
              <p className="text-sm text-text-muted mt-2 line-clamp-2">
                {venue.description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
            <div className="flex flex-wrap gap-1.5">
              {venue.amenities?.slice(0, 4).map((amenity) => (
                <span
                  key={amenity}
                  className="px-2 py-0.5 rounded-full bg-accent-muted text-accent text-xs"
                >
                  {amenity}
                </span>
              ))}
            </div>
            <div className="text-right shrink-0 ml-4">
              <span className="text-xl font-bold text-text-primary">
                ₹{venue.basePrice}
              </span>
              <span className="text-text-muted text-xs ml-1">/hr</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
