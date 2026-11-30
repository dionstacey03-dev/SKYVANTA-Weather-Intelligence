import type { UserPreferences } from '@/types/weather';

export type UnitPreference = Pick<
  UserPreferences,
  'temperature_unit' | 'wind_unit' | 'pressure_unit' | 'precipitation_unit'
>;

export const DEFAULT_UNITS: UnitPreference = {
  temperature_unit: 'celsius',
  wind_unit: 'kmh',
  pressure_unit: 'hpa',
  precipitation_unit: 'mm',
};

/** Canonical units from the provider: °C, km/h, hPa, mm, km. */
export const celsiusToFahrenheit = (c: number): number => (c * 9) / 5 + 32;
export const fahrenheitToCelsius = (f: number): number => ((f - 32) * 5) / 9;
export const kmhToMph = (kmh: number): number => kmh * 0.6213711922;
export const kmhToMs = (kmh: number): number => kmh / 3.6;
export const hpaToInHg = (hpa: number): number => hpa * 0.0295299830714;
export const hpaToMmHg = (hpa: number): number => hpa * 0.750061683;
export const mmToInch = (mm: number): number => mm / 25.4;
export const kmToMiles = (km: number): number => km * 0.6213711922;

export function formatTemperature(celsius: number | null | undefined, units: UnitPreference, digits = 0): string {
  if (celsius == null || !Number.isFinite(celsius)) return '—';
  const value = units.temperature_unit === 'fahrenheit' ? celsiusToFahrenheit(celsius) : celsius;
  return `${value.toFixed(digits)}°`;
}

export function temperatureSymbol(units: UnitPreference): string {
  return units.temperature_unit === 'fahrenheit' ? '°F' : '°C';
}

export function formatWind(kmh: number | null | undefined, units: UnitPreference, digits = 0): string {
  if (kmh == null || !Number.isFinite(kmh)) return '—';
  if (units.wind_unit === 'mph') return `${kmhToMph(kmh).toFixed(digits)} mph`;
  if (units.wind_unit === 'ms') return `${kmhToMs(kmh).toFixed(digits)} m/s`;
  return `${kmh.toFixed(digits)} km/h`;
}

export function windSymbol(units: UnitPreference): string {
  return units.wind_unit === 'mph' ? 'mph' : units.wind_unit === 'ms' ? 'm/s' : 'km/h';
}

export function formatPressure(hpa: number | null | undefined, units: UnitPreference, digits = 0): string {
  if (hpa == null || !Number.isFinite(hpa)) return '—';
  if (units.pressure_unit === 'inhg') return `${hpaToInHg(hpa).toFixed(digits + 1)} inHg`;
  if (units.pressure_unit === 'mmhg') return `${hpaToMmHg(hpa).toFixed(digits)} mmHg`;
  return `${hpa.toFixed(digits)} hPa`;
}

export function formatPrecipitation(mm: number | null | undefined, units: UnitPreference, digits = 1): string {
  if (mm == null || !Number.isFinite(mm)) return '—';
  if (units.precipitation_unit === 'inch') return `${mmToInch(mm).toFixed(2)} in`;
  return `${mm.toFixed(digits)} mm`;
}

export function formatVisibility(km: number | null | undefined, units: UnitPreference, digits = 1): string {
  if (km == null || !Number.isFinite(km)) return '—';
  if (units.temperature_unit === 'fahrenheit') return `${kmToMiles(km).toFixed(digits)} mi`;
  return `${km.toFixed(digits)} km`;
}

/** Convert a canonical °C chart value into the user's chosen scale; gaps stay null. */
export function chartTemperature(celsius: number | null | undefined, units: UnitPreference): number | null {
  if (celsius == null || !Number.isFinite(celsius)) return null;
  const value = units.temperature_unit === 'fahrenheit' ? celsiusToFahrenheit(celsius) : celsius;
  return Math.round(value * 10) / 10;
}

export function chartWind(kmh: number | null | undefined, units: UnitPreference): number | null {
  if (kmh == null || !Number.isFinite(kmh)) return null;
  const value = units.wind_unit === 'mph' ? kmhToMph(kmh) : units.wind_unit === 'ms' ? kmhToMs(kmh) : kmh;
  return Math.round(value * 10) / 10;
}

export function chartPrecipitation(mm: number | null | undefined, units: UnitPreference): number | null {
  if (mm == null || !Number.isFinite(mm)) return null;
  const value = units.precipitation_unit === 'inch' ? mmToInch(mm) : mm;
  return Math.round(value * 100) / 100;
}
