import { useQuery } from '@tanstack/react-query';
import { weatherService } from '@/services/weatherService';
import type { GeoLocation } from '@/types/weather';

export const weatherKeys = {
  all: ['skyvanta', 'weather'] as const,
  current: (lat: number, lon: number) => [...weatherKeys.all, 'current', lat, lon] as const,
  hourly: (lat: number, lon: number, hours: number) => [...weatherKeys.all, 'hourly', lat, lon, hours] as const,
  daily: (lat: number, lon: number, days: number) => [...weatherKeys.all, 'daily', lat, lon, days] as const,
  air: (lat: number, lon: number) => [...weatherKeys.all, 'air', lat, lon] as const,
  alerts: (lat: number, lon: number) => [...weatherKeys.all, 'alerts', lat, lon] as const,
  insights: (lat: number, lon: number) => [...weatherKeys.all, 'insights', lat, lon] as const,
  historical: (lat: number, lon: number, from: string, to: string) => [...weatherKeys.all, 'historical', lat, lon, from, to] as const,
};

const STALE_TIME = 5 * 60 * 1000;

/** Marks every provenance field in a cached payload so offline data is never shown as live. */
export function markStale<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => markStale(item)) as T;
  if (!value || typeof value !== 'object') return value;
  const copy = { ...(value as Record<string, unknown>) };
  if ('stale' in copy) copy.stale = true;
  if (copy.source && typeof copy.source === 'object') copy.source = { ...(copy.source as Record<string, unknown>), stale: true };
  if (copy.current && typeof copy.current === 'object') {
    const current = { ...(copy.current as Record<string, unknown>) };
    if (current.source && typeof current.source === 'object') current.source = { ...(current.source as Record<string, unknown>), stale: true };
    copy.current = current;
  }
  return copy as T;
}

/**
 * Caches the last successful response per query in localStorage. When the
 * network fails (including offline PWA reloads), the cached response is
 * returned with explicit stale markers instead of showing an error or fake data.
 */
export function withOfflineCache<T>(queryKey: readonly unknown[], fetcher: () => Promise<T>): () => Promise<T> {
  const storageKey = `skyvanta:offline:${JSON.stringify(queryKey)}`;
  return async () => {
    try {
      const fresh = await fetcher();
      try { localStorage.setItem(storageKey, JSON.stringify(fresh)); } catch { /* storage may be full or disabled */ }
      return fresh;
    } catch (error) {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) return markStale(JSON.parse(raw) as T);
      } catch { /* fall through to the original error */ }
      throw error;
    }
  };
}

export function useWeather(location: GeoLocation) {
  const queryKey = weatherKeys.current(location.latitude, location.longitude);
  return useQuery({
    queryKey,
    queryFn: withOfflineCache(queryKey, () => weatherService.current(location.latitude, location.longitude)),
    staleTime: STALE_TIME,
    retry: 2,
  });
}

export function useHourly(location: GeoLocation, hours = 48) {
  const queryKey = weatherKeys.hourly(location.latitude, location.longitude, hours);
  return useQuery({
    queryKey,
    queryFn: withOfflineCache(queryKey, () => weatherService.hourly(location.latitude, location.longitude, hours)),
    staleTime: STALE_TIME,
  });
}

export function useDaily(location: GeoLocation, days = 14) {
  const queryKey = weatherKeys.daily(location.latitude, location.longitude, days);
  return useQuery({
    queryKey,
    queryFn: withOfflineCache(queryKey, () => weatherService.daily(location.latitude, location.longitude, days)),
    staleTime: STALE_TIME,
  });
}

export function useAirQuality(location: GeoLocation) {
  const queryKey = weatherKeys.air(location.latitude, location.longitude);
  return useQuery({
    queryKey,
    queryFn: withOfflineCache(queryKey, () => weatherService.airQuality(location.latitude, location.longitude)),
    staleTime: 10 * 60 * 1000,
  });
}

export function useAlerts(location: GeoLocation) {
  const queryKey = weatherKeys.alerts(location.latitude, location.longitude);
  return useQuery({
    queryKey,
    queryFn: withOfflineCache(queryKey, () => weatherService.alerts(location.latitude, location.longitude)),
    staleTime: 5 * 60 * 1000,
  });
}

export function useInsights(location: GeoLocation) {
  const queryKey = weatherKeys.insights(location.latitude, location.longitude);
  return useQuery({
    queryKey,
    queryFn: withOfflineCache(queryKey, () => weatherService.insights(location.latitude, location.longitude)),
    staleTime: 10 * 60 * 1000,
  });
}

export function useHistorical(location: GeoLocation, startDate: string, endDate: string, enabled = true) {
  const queryKey = weatherKeys.historical(location.latitude, location.longitude, startDate, endDate);
  return useQuery({
    queryKey,
    queryFn: withOfflineCache(queryKey, () => weatherService.historical(location.latitude, location.longitude, startDate, endDate)),
    enabled,
    staleTime: 30 * 60 * 1000,
  });
}
