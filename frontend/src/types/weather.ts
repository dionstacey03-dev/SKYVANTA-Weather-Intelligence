export interface GeoLocation {
  id?: string;
  name: string;
  country: string;
  admin1?: string | null;
  latitude: number;
  longitude: number;
  timezone?: string;
  elevation?: number | null;
  country_code?: string | null;
}

export interface DataSource {
  provider: string;
  url?: string | null;
  updated_at: string;
  stale?: boolean;
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparent_temperature: number | null;
  humidity: number | null;
  wind_speed: number | null;
  wind_direction: number | null;
  pressure: number | null;
  visibility: number | null;
  cloud_cover: number | null;
  uv_index: number | null;
  dew_point: number | null;
  weather_code: number | null;
  condition: string;
  is_day: boolean;
  precipitation: number;
  sunrise?: string | null;
  sunset?: string | null;
  source: DataSource;
}

export interface HourlyPoint {
  time: string;
  temperature: number;
  apparent_temperature?: number | null;
  precipitation_probability: number | null;
  precipitation: number | null;
  wind_speed: number | null;
  wind_direction?: number | null;
  humidity: number | null;
  uv_index: number | null;
  cloud_cover: number | null;
  weather_code: number | null;
}

export interface DailyPoint {
  date: string;
  temperature_max: number;
  temperature_min: number;
  precipitation_probability: number | null;
  precipitation: number | null;
  wind_speed: number | null;
  uv_index: number | null;
  weather_code: number | null;
  sunrise?: string | null;
  sunset?: string | null;
}

export interface AirQuality {
  time: string;
  european_aqi?: number | null;
  us_aqi?: number | null;
  pm2_5?: number | null;
  pm10?: number | null;
  carbon_monoxide?: number | null;
  nitrogen_dioxide?: number | null;
  ozone?: number | null;
  sulphur_dioxide?: number | null;
  source: DataSource;
}

export interface WeatherBundle {
  location: GeoLocation;
  current: CurrentWeather;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
  air_quality: AirQuality | null;
  source: DataSource;
  generated_at: string;
  stale: boolean;
}

export interface HourlyResponse {
  location: GeoLocation;
  hourly: HourlyPoint[];
  source: DataSource;
  stale: boolean;
}

export interface DailyResponse {
  location: GeoLocation;
  daily: DailyPoint[];
  source: DataSource;
  stale: boolean;
}

export interface HistoricalResponse {
  location: GeoLocation;
  start_date: string;
  end_date: string;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
  source: DataSource;
  stale: boolean;
}

export interface AlertItem {
  id: string;
  location_name: string;
  kind: string;
  severity: 'extreme' | 'severe' | 'moderate' | 'minor' | 'info';
  title: string;
  description: string;
  source_type: 'official' | 'provider' | 'derived';
  source_name: string;
  issued_at: string;
  expires_at?: string | null;
  is_read?: boolean;
}

export interface AlertResponse {
  location: GeoLocation;
  alerts: AlertItem[];
  official_warnings_available: boolean;
  note: string;
  source: DataSource;
}

export interface ComparisonLocation {
  location: GeoLocation;
  current: CurrentWeather | null;
  error?: string | null;
}

export interface TravelPoint {
  date: string;
  temperature_max?: number | null;
  temperature_min?: number | null;
  precipitation_probability?: number | null;
  precipitation?: number | null;
  weather_code?: number | null;
}

export interface TravelResponse {
  destination: GeoLocation;
  origin?: GeoLocation | null;
  start_date: string;
  end_date: string;
  points: TravelPoint[];
  within_forecast_range: boolean;
  note: string;
  source: DataSource | null;
}

export interface InsightResponse {
  headline: string;
  insights: string[];
  activity_scores: Array<{
    activity: string;
    score: number;
    reason: string;
  }>;
  uncertainty: string;
}

export interface PageMeta {
  page: number;
  page_size: number;
  total: number;
}

export interface SavedLocation {
  id: string;
  location: GeoLocation;
  is_favorite: boolean;
  is_default: boolean;
  created_at: string;
}

export interface UserPreferences {
  temperature_unit: 'celsius' | 'fahrenheit';
  wind_unit: 'kmh' | 'mph' | 'ms';
  pressure_unit: 'hpa' | 'inhg' | 'mmhg';
  precipitation_unit: 'mm' | 'inch';
  theme: 'dark' | 'light' | 'system';
  notifications_enabled: boolean;
  alert_email: boolean;
  alert_high_uv: boolean;
  alert_heavy_rain: boolean;
  alert_strong_wind: boolean;
  alert_poor_air: boolean;
  alert_high_temperature: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  full_name?: string | null;
  is_verified: boolean;
  created_at: string;
}
