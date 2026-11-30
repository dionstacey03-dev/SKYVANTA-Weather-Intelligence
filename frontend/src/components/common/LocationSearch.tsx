import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Crosshair, Loader2, MapPin, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { weatherService } from '@/services/weatherService';
import { useDebounce } from '@/hooks/useDebounce';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useLocations } from '@/context/LocationContext';
import { locationLabel } from '@/utils/format';
import type { GeoLocation } from '@/types/weather';
import { cn } from '@/lib/cn';

interface LocationSearchProps {
  onSelect?: (location: GeoLocation) => void;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
  showGeolocation?: boolean;
  size?: 'default' | 'compact';
}

export function LocationSearch({ onSelect, placeholder = 'Search any city or coordinates…', autoFocus, className, showGeolocation = true, size = 'default' }: LocationSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const debounced = useDebounce(query, 320);
  const containerRef = useRef<HTMLDivElement>(null);
  const { recentSearches, setLocation } = useLocations();
  const { locate, loading: locating, error: geoError } = useGeolocation();

  const { data: results = [], isFetching } = useQuery({
    queryKey: ['skyvanta', 'geocode', debounced],
    queryFn: () => weatherService.geocode(debounced, 8),
    enabled: debounced.trim().length >= 2,
    staleTime: 24 * 60 * 60 * 1000,
  });

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const select = (location: GeoLocation) => {
    setLocation(location);
    onSelect?.(location);
    setQuery('');
    setOpen(false);
  };

  const coordinateMatch = /^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(query);
  const coordinateResult: GeoLocation | null = coordinateMatch
    ? {
        name: `${coordinateMatch[1]}, ${coordinateMatch[2]}`,
        country: 'Coordinates',
        latitude: Number(coordinateMatch[1]),
        longitude: Number(coordinateMatch[2]),
      }
    : null;

  const displayed = coordinateResult ? [coordinateResult, ...results] : query.length < 2 ? recentSearches.slice(0, 5) : results;

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
            if (event.key === 'Enter' && displayed[0]) select(displayed[0]);
          }}
          placeholder={placeholder}
          autoFocus={autoFocus}
          aria-label="Search locations"
          className={cn('pl-10 pr-20', size === 'compact' && 'h-9 text-xs')}
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {query && <button aria-label="Clear search" onClick={() => { setQuery(''); setOpen(false); }} className="rounded-md p-1 text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>}
          {showGeolocation && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label="Use my current location"
              title="Use my current location (requires permission)"
              onClick={async () => { const found = await locate(); if (found) select(found); }}
            >
              {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4 text-primary" />}
            </Button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {open && (query.length >= 2 || recentSearches.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute left-0 right-0 top-[calc(100%+8px)] z-[70] max-h-80 overflow-y-auto rounded-2xl border border-border bg-card/95 p-1.5 shadow-2xl backdrop-blur-xl"
          >
            <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              {query.length < 2 ? 'Recent locations' : isFetching ? 'Searching…' : `${displayed.length} result${displayed.length === 1 ? '' : 's'}`}
            </div>
            {displayed.length === 0 && !isFetching && <p className="px-3 py-4 text-sm text-muted-foreground">No matching locations. Try a city name or “latitude, longitude”.</p>}
            {displayed.map((item, index) => (
              <button
                key={`${item.name}-${item.latitude}-${item.longitude}-${index}`}
                onClick={() => select(item)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-accent/70"
              >
                <span className="rounded-lg border border-primary/20 bg-primary/10 p-2"><MapPin className="h-3.5 w-3.5 text-primary" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{locationLabel(item.name, item.admin1, item.country)}</span>
                </span>
                <span className="shrink-0 text-[10px] text-muted-foreground">{item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}</span>
              </button>
            ))}
            {geoError && <p className="border-t border-border px-3 py-2 text-xs text-amber-400">{geoError}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
