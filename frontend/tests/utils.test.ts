import { describe, expect, it } from 'vitest';
import { conditionKind, conditionLabel, compassDirection, uvCategory } from '@/utils/conditions';
import { DEFAULT_UNITS, formatPrecipitation, formatTemperature, formatWind } from '@/utils/units';

describe('unit formatting', () => {
  it('formats provider canonical values in celsius and fahrenheit', () => {
    expect(formatTemperature(0, DEFAULT_UNITS)).toBe('0°');
    expect(formatTemperature(0, { ...DEFAULT_UNITS, temperature_unit: 'fahrenheit' })).toBe('32°');
    expect(formatTemperature(null, DEFAULT_UNITS)).toBe('—');
  });

  it('formats wind and precipitation without inventing missing values', () => {
    expect(formatWind(36, DEFAULT_UNITS)).toBe('36 km/h');
    expect(formatWind(36, { ...DEFAULT_UNITS, wind_unit: 'ms' })).toBe('10 m/s');
    expect(formatWind(null, DEFAULT_UNITS)).toBe('—');
    expect(formatPrecipitation(25.4, { ...DEFAULT_UNITS, precipitation_unit: 'inch' })).toBe('1.00 in');
    expect(formatPrecipitation(null, DEFAULT_UNITS)).toBe('—');
  });
});

describe('condition interpretation', () => {
  it('maps WMO codes from Open-Meteo to readable labels', () => {
    expect(conditionKind(61)).toBe('rain');
    expect(conditionLabel(95)).toBe('Thunderstorm');
    expect(conditionLabel(null)).toBe('Unknown conditions');
    expect(compassDirection(270)).toBe('W');
  });

  it('reports unavailable UV rather than treating it as low', () => {
    expect(uvCategory(null).label).toBe('Unavailable');
    expect(uvCategory(8).label).toBe('Very high');
  });
});
