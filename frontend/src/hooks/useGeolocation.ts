import { useState } from 'react';
import type { GeoLocation } from '@/types/weather';
import { weatherService } from '@/services/weatherService';

/** Requests precise browser position only after an explicit user action. */
export function useGeolocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locate = async (): Promise<GeoLocation | null> => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 12_000, maximumAge: 300_000 });
      });
      const { latitude, longitude } = position.coords;
      try {
        return await weatherService.reverseGeocode(latitude, longitude);
      } catch {
        return { name: `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`, country: 'Current position', latitude, longitude };
      }
    } catch (err) {
      setError(err instanceof GeolocationPositionError && err.code === 1 ? 'Location permission was denied. You can still search for any city.' : 'Could not determine your location.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { locate, loading, error };
}
