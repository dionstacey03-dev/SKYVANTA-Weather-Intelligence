import { apiFetch } from './api';
import type {
  AlertResponse,
  ComparisonLocation,
  DailyResponse,
  GeoLocation,
  HistoricalResponse,
  HourlyResponse,
  InsightResponse,
  TravelResponse,
  WeatherBundle,
} from '@/types/weather';

const coords = (loc: GeoLocation) => ({ latitude: loc.latitude, longitude: loc.longitude });

export const weatherService = {
  current(lat: number, lon: number) {
    return apiFetch<WeatherBundle>('/weather/current', { params: { latitude: lat, longitude: lon } });
  },
  hourly(lat: number, lon: number, hours = 48) {
    return apiFetch<HourlyResponse>('/weather/hourly', { params: { latitude: lat, longitude: lon, hours } });
  },
  daily(lat: number, lon: number, days = 14) {
    return apiFetch<DailyResponse>('/weather/daily', { params: { latitude: lat, longitude: lon, days } });
  },
  airQuality(lat: number, lon: number) {
    return apiFetch<WeatherBundle['air_quality']>('/air-quality', { params: { latitude: lat, longitude: lon } });
  },
  geocode(query: string, limit = 8) {
    return apiFetch<GeoLocation[]>('/geocoding/search', { params: { query, limit } });
  },
  reverseGeocode(latitude: number, longitude: number) {
    return apiFetch<GeoLocation>('/geocoding/reverse', { params: { latitude, longitude } });
  },
  alerts(lat: number, lon: number) {
    return apiFetch<AlertResponse>('/alerts', { params: { latitude: lat, longitude: lon } });
  },
  historical(lat: number, lon: number, startDate: string, endDate: string) {
    return apiFetch<HistoricalResponse>('/historical', { params: { latitude: lat, longitude: lon, start_date: startDate, end_date: endDate } });
  },
  insights(lat: number, lon: number) {
    return apiFetch<InsightResponse>('/insights', { params: { latitude: lat, longitude: lon } });
  },
  async compare(locations: GeoLocation[]): Promise<ComparisonLocation[]> {
    return apiFetch<ComparisonLocation[]>('/weather/compare', {
      method: 'POST',
      body: JSON.stringify({
        locations: locations.map((loc, index) => ({
          name: loc.name,
          latitude: loc.latitude,
          longitude: loc.longitude,
          country: loc.country,
          admin1: loc.admin1,
          timezone: loc.timezone,
          label: `Location ${index + 1}`,
        })),
      }),
    });
  },
  travel(destination: GeoLocation, startDate: string, endDate: string) {
    return apiFetch<TravelResponse>('/travel', {
      method: 'POST',
      body: JSON.stringify({ destination: coords(destination), start_date: startDate, end_date: endDate }),
    });
  },
  mapPoints(bounds: { north: number; south: number; east: number; west: number }, layer: 'temperature' | 'precipitation' | 'wind' | 'cloud') {
    return apiFetch<{ points: Array<{ latitude: number; longitude: number; value: number | null; name?: string }>; layer: string; source: string }>('/map/points', {
      params: { ...bounds, layer },
    });
  },
};

export type { GeoLocation };
