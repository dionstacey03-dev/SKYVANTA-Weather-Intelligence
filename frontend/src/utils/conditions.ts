export type ConditionKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm' | 'unknown';

/** WMO weather interpretation codes (https://open-meteo.com/en/docs). */
const CODE_KINDS: Record<number, ConditionKind> = {
  0: 'clear',
  1: 'clear',
  2: 'partly',
  3: 'cloudy',
  45: 'fog',
  48: 'fog',
  51: 'drizzle',
  53: 'drizzle',
  55: 'drizzle',
  56: 'drizzle',
  57: 'drizzle',
  61: 'rain',
  63: 'rain',
  65: 'rain',
  66: 'rain',
  67: 'rain',
  71: 'snow',
  73: 'snow',
  75: 'snow',
  77: 'snow',
  80: 'rain',
  81: 'rain',
  82: 'rain',
  85: 'snow',
  86: 'snow',
  95: 'storm',
  96: 'storm',
  99: 'storm',
};

export function conditionKind(code: number | null | undefined): ConditionKind {
  if (code == null) return 'unknown';
  return CODE_KINDS[code] ?? 'unknown';
}

export function conditionLabel(code: number | null | undefined): string {
  switch (conditionKind(code)) {
    case 'clear':
      return code === 1 ? 'Mainly clear' : 'Clear sky';
    case 'partly':
      return 'Partly cloudy';
    case 'cloudy':
      return 'Overcast';
    case 'fog':
      return 'Foggy';
    case 'drizzle':
      return 'Drizzle';
    case 'rain':
      return code === 80 || code === 81 || code === 82 ? 'Rain showers' : 'Rain';
    case 'snow':
      return 'Snow';
    case 'storm':
      return 'Thunderstorm';
    default:
      return 'Unknown conditions';
  }
}

export const CONDITION_GRADIENTS: Record<ConditionKind, string> = {
  clear: 'from-[#0B2C52] via-[#123E6B] to-[#1B6FA8]',
  partly: 'from-[#0B2340] via-[#174269] to-[#377BA5]',
  cloudy: 'from-[#101B2B] via-[#233547] to-[#40586E]',
  fog: 'from-[#131F2C] via-[#2B3F4C] to-[#60717C]',
  drizzle: 'from-[#0A1C33] via-[#153453] to-[#2B6087]',
  rain: 'from-[#08172B] via-[#102B49] to-[#1F5075]',
  snow: 'from-[#12253C] via-[#33546F] to-[#7FA0B5]',
  storm: 'from-[#080F1F] via-[#1E2140] to-[#3C3566]',
  unknown: 'from-[#071427] via-[#0B1F3A] to-[#123A5E]',
};

export function compassDirection(degrees: number | null | undefined): string {
  if (degrees == null || !Number.isFinite(degrees)) return '—';
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return directions[Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16] ?? '—';
}

export function uvCategory(uv: number | null | undefined): { label: string; tone: string; color: string } {
  if (uv == null) return { label: 'Unavailable', tone: 'muted', color: '#94A3B8' };
  if (uv < 3) return { label: 'Low', tone: 'low', color: '#34D399' };
  if (uv < 6) return { label: 'Moderate', tone: 'moderate', color: '#FBBF24' };
  if (uv < 8) return { label: 'High', tone: 'high', color: '#FB923C' };
  if (uv < 11) return { label: 'Very high', tone: 'very-high', color: '#F87171' };
  return { label: 'Extreme', tone: 'extreme', color: '#C084FC' };
}

export function aqiCategory(aqi: number | null | undefined): { label: string; color: string; description: string } {
  if (aqi == null) return { label: 'Unavailable', color: '#94A3B8', description: 'Air quality data is not available for this location.' };
  if (aqi <= 20) return { label: 'Good', color: '#34D399', description: 'Air quality is satisfactory.' };
  if (aqi <= 40) return { label: 'Fair', color: '#A3E635', description: 'Air quality is acceptable.' };
  if (aqi <= 60) return { label: 'Moderate', color: '#FBBF24', description: 'Some pollutants may be a concern for sensitive groups.' };
  if (aqi <= 80) return { label: 'Poor', color: '#FB923C', description: 'Sensitive groups should reduce prolonged outdoor exertion.' };
  if (aqi <= 100) return { label: 'Very poor', color: '#F87171', description: 'Everyone may begin to experience health effects.' };
  return { label: 'Extremely poor', color: '#C084FC', description: 'Health alert: everyone may experience serious effects.' };
}
