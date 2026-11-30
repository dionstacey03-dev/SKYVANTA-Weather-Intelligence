from __future__ import annotations

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class CoordinatesIn(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class LocationOut(ORMModel):
    name: str
    country: str = ''
    admin1: str | None = None
    latitude: float
    longitude: float
    timezone: str | None = None
    elevation: float | None = None
    country_code: str | None = None
    id: str | None = None


class GeocodeOut(LocationOut):
    pass


class DataSourceOut(BaseModel):
    provider: str
    url: str | None = None
    updated_at: datetime
    stale: bool = False


class CurrentOut(BaseModel):
    time: datetime
    temperature: float
    apparent_temperature: float | None = None
    humidity: float | None = None
    wind_speed: float | None = None
    wind_direction: float | None = None
    pressure: float | None = None
    visibility: float | None = None
    cloud_cover: float | None = None
    uv_index: float | None = None
    dew_point: float | None = None
    weather_code: int | None = None
    condition: str = 'Unknown conditions'
    is_day: bool = True
    precipitation: float | None = None
    sunrise: datetime | None = None
    sunset: datetime | None = None
    source: DataSourceOut


class HourlyOut(BaseModel):
    time: datetime
    temperature: float
    apparent_temperature: float | None = None
    precipitation_probability: float | None = None
    precipitation: float | None = None
    wind_speed: float | None = None
    wind_direction: float | None = None
    humidity: float | None = None
    uv_index: float | None = None
    cloud_cover: float | None = None
    weather_code: int | None = None


class DailyOut(BaseModel):
    date: date
    temperature_max: float
    temperature_min: float
    precipitation_probability: float | None = None
    precipitation: float | None = None
    wind_speed: float | None = None
    uv_index: float | None = None
    weather_code: int | None = None
    sunrise: datetime | None = None
    sunset: datetime | None = None


class AirQualityOut(BaseModel):
    time: datetime
    european_aqi: float | None = None
    us_aqi: float | None = None
    pm2_5: float | None = None
    pm10: float | None = None
    carbon_monoxide: float | None = None
    nitrogen_dioxide: float | None = None
    ozone: float | None = None
    sulphur_dioxide: float | None = None
    source: DataSourceOut


class WeatherBundleOut(BaseModel):
    location: LocationOut
    current: CurrentOut
    hourly: list[HourlyOut]
    daily: list[DailyOut]
    air_quality: AirQualityOut | None = None
    source: DataSourceOut
    generated_at: datetime
    stale: bool = False


class HourlyResponseOut(BaseModel):
    location: LocationOut
    hourly: list[HourlyOut]
    source: DataSourceOut
    stale: bool = False


class DailyResponseOut(BaseModel):
    location: LocationOut
    daily: list[DailyOut]
    source: DataSourceOut
    stale: bool = False


class HistoricalResponseOut(BaseModel):
    location: LocationOut
    start_date: date
    end_date: date
    hourly: list[HourlyOut]
    daily: list[DailyOut]
    source: DataSourceOut
    stale: bool = False


class AlertOut(BaseModel):
    id: str
    location_name: str
    kind: str
    severity: Literal['extreme', 'severe', 'moderate', 'minor', 'info']
    title: str
    description: str
    source_type: Literal['official', 'provider', 'derived']
    source_name: str
    issued_at: datetime
    expires_at: datetime | None = None
    is_read: bool = False


class AlertResponseOut(BaseModel):
    location: LocationOut
    alerts: list[AlertOut]
    official_warnings_available: bool
    note: str
    source: DataSourceOut


class ActivityScoreOut(BaseModel):
    activity: str
    score: int
    reason: str


class InsightOut(BaseModel):
    headline: str
    insights: list[str]
    activity_scores: list[ActivityScoreOut]
    uncertainty: str


class CompareLocationIn(CoordinatesIn):
    name: str
    country: str = ''
    admin1: str | None = None
    timezone: str | None = None
    label: str | None = None


class CompareBatchIn(BaseModel):
    locations: list[CompareLocationIn] = Field(min_length=2, max_length=5)


class CompareOut(BaseModel):
    location: LocationOut
    current: CurrentOut | None = None
    error: str | None = None


class TravelIn(BaseModel):
    destination: CoordinatesIn
    destination_name: str | None = None
    start_date: date
    end_date: date


class TravelPointOut(BaseModel):
    date: date
    temperature_max: float | None = None
    temperature_min: float | None = None
    precipitation_probability: float | None = None
    precipitation: float | None = None
    weather_code: int | None = None


class TravelResponseOut(BaseModel):
    destination: LocationOut
    start_date: date
    end_date: date
    points: list[TravelPointOut]
    within_forecast_range: bool
    note: str
    source: DataSourceOut | None = None


class MapPointOut(BaseModel):
    latitude: float
    longitude: float
    value: float | None = None
    name: str | None = None


class ReportIn(BaseModel):
    location: LocationOut
    days: int = Field(default=7, ge=1, le=14)
    include_air_quality: bool = True


class MapPointsOut(BaseModel):
    points: list[MapPointOut]
    layer: str
    source: str
    note: str | None = None
    stale: bool = False

