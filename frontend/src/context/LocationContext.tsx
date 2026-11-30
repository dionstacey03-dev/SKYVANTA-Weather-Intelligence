import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { GeoLocation, SavedLocation } from '@/types/weather';
import { authService } from '@/services/authService';
import { errorMessage } from '@/services/api';
import { useToast } from './ToastContext';

export const DEFAULT_LOCATION: GeoLocation = {
  name: 'Colombo',
  country: 'Sri Lanka',
  admin1: 'Western Province',
  latitude: 6.9271,
  longitude: 79.8612,
  timezone: 'Asia/Colombo',
};

interface LocationContextValue {
  location: GeoLocation;
  savedLocations: SavedLocation[];
  recentSearches: GeoLocation[];
  setLocation: (location: GeoLocation) => void;
  saveLocation: (location: GeoLocation) => Promise<void>;
  toggleFavorite: (id: string, favorite: boolean) => Promise<void>;
  removeLocation: (id: string) => Promise<void>;
  addRecentSearch: (location: GeoLocation) => void;
  clearRecentSearches: () => void;
  refreshSaved: () => Promise<void>;
}

const LocationContext = createContext<LocationContextValue | null>(null);

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const [location, setLocationState] = useState<GeoLocation>(() => readJson('skyvanta.location', DEFAULT_LOCATION));
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>(() => readJson('skyvanta.saved', []));
  const [recentSearches, setRecentSearches] = useState<GeoLocation[]>(() => readJson('skyvanta.recent', []));

  useEffect(() => localStorage.setItem('skyvanta.location', JSON.stringify(location)), [location]);
  useEffect(() => localStorage.setItem('skyvanta.saved', JSON.stringify(savedLocations)), [savedLocations]);
  useEffect(() => localStorage.setItem('skyvanta.recent', JSON.stringify(recentSearches)), [recentSearches]);

  const refreshSaved = useCallback(async () => {
    try {
      const remote = await authService.savedLocations();
      setSavedLocations(remote);
    } catch {
      // Anonymous users keep their local list. Signed-in users keep cached data
      // and surface an error only on explicit mutation.
    }
  }, []);

  useEffect(() => {
    void refreshSaved();
  }, [refreshSaved]);

  const setLocation = useCallback((next: GeoLocation) => {
    setLocationState(next);
    setRecentSearches((current) => [next, ...current.filter((item) => Math.abs(item.latitude - next.latitude) > 0.0001 || Math.abs(item.longitude - next.longitude) > 0.0001)].slice(0, 12));
  }, []);

  const saveLocation = useCallback(async (loc: GeoLocation) => {
    try {
      const created = await authService.saveLocation({
        name: loc.name,
        country: loc.country,
        latitude: loc.latitude,
        longitude: loc.longitude,
        admin1: loc.admin1,
        timezone: loc.timezone,
      });
      setSavedLocations((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      toast.success(`${loc.name} saved to your locations`);
    } catch (error) {
      // Local fallback keeps the feature useful when the API/auth is unavailable.
      const local: SavedLocation = {
        id: `local-${Date.now()}`,
        location: loc,
        is_favorite: false,
        is_default: false,
        created_at: new Date().toISOString(),
      };
      setSavedLocations((current) => [local, ...current]);
      toast.info(`Saved locally — ${errorMessage(error)}`);
    }
  }, [toast]);

  const toggleFavorite = useCallback(async (id: string, favorite: boolean) => {
    setSavedLocations((current) => current.map((item) => (item.id === id ? { ...item, is_favorite: favorite } : item)));
    if (id.startsWith('local-')) return;
    try {
      await authService.updateSavedLocation(id, { is_favorite: favorite });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }, [toast]);

  const removeLocation = useCallback(async (id: string) => {
    setSavedLocations((current) => current.filter((item) => item.id !== id));
    if (id.startsWith('local-')) return;
    try {
      await authService.deleteSavedLocation(id);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }, [toast]);

  const addRecentSearch = useCallback((loc: GeoLocation) => setLocation(loc), [setLocation]);
  const clearRecentSearches = useCallback(() => setRecentSearches([]), []);

  const value = useMemo(
    () => ({ location, savedLocations, recentSearches, setLocation, saveLocation, toggleFavorite, removeLocation, addRecentSearch, clearRecentSearches, refreshSaved }),
    [location, savedLocations, recentSearches, setLocation, saveLocation, toggleFavorite, removeLocation, addRecentSearch, clearRecentSearches, refreshSaved],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocations(): LocationContextValue {
  const context = useContext(LocationContext);
  if (!context) throw new Error('useLocations must be used within LocationProvider');
  return context;
}
