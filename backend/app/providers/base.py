from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ProviderError(Exception):
    """Base class for provider failures. Never expose raw provider bodies to clients."""

    def __init__(self, message: str, status_code: int = 502, retryable: bool = False) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.retryable = retryable


class ProviderTimeout(ProviderError):
    def __init__(self, message: str = 'Weather provider timed out') -> None:
        super().__init__(message, 504, True)


class ProviderRateLimit(ProviderError):
    def __init__(self, message: str = 'Weather provider rate limit reached', retry_after: float = 1.0) -> None:
        super().__init__(message, 429, True)
        self.retry_after = retry_after


class ProviderValidationError(ProviderError):
    def __init__(self, message: str = 'Weather provider returned an unexpected response') -> None:
        super().__init__(message, 502, False)


class ProviderLocation(BaseModel):
    model_config = ConfigDict(extra='ignore')
    name: str
    country: str = ''
    admin1: str | None = None
    latitude: float
    longitude: float
    timezone: str | None = None
    elevation: float | None = None
    country_code: str | None = None


class ProviderCurrent(BaseModel):
    model_config = ConfigDict(extra='ignore')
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
    is_day: bool = True
    precipitation: float = 0.0
    sunrise: datetime | None = None
    sunset: datetime | None = None


class ProviderHourly(BaseModel):
    model_config = ConfigDict(extra='ignore')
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
    visibility: float | None = None
    weather_code: int | None = None


class ProviderDaily(BaseModel):
    model_config = ConfigDict(extra='ignore')
    date: datetime
    temperature_max: float
    temperature_min: float
    precipitation_probability: float | None = None
    precipitation: float | None = None
    wind_speed: float | None = None
    uv_index: float | None = None
    weather_code: int | None = None
    sunrise: datetime | None = None
    sunset: datetime | None = None


class ProviderAirQuality(BaseModel):
    model_config = ConfigDict(extra='ignore')
    time: datetime
    european_aqi: float | None = None
    us_aqi: float | None = None
    pm2_5: float | None = None
    pm10: float | None = None
    carbon_monoxide: float | None = None
    nitrogen_dioxide: float | None = None
    ozone: float | None = None
    sulphur_dioxide: float | None = None


class ProviderSnapshot(BaseModel):
    current: ProviderCurrent
    hourly: list[ProviderHourly] = Field(default_factory=list)
    daily: list[ProviderDaily] = Field(default_factory=list)
    air_quality: ProviderAirQuality | None = None
    updated_at: datetime


class WeatherProvider(ABC):
    """Abstraction allowing providers to be swapped without changing API routes."""

    name: str = 'base'
    url: str = ''

    @abstractmethod
    async def get_snapshot(self, latitude: float, longitude: float, hours: int = 48, days: int = 14) -> ProviderSnapshot: ...

    @abstractmethod
    async def get_hourly(self, latitude: float, longitude: float, hours: int = 48) -> tuple[list[ProviderHourly], datetime]: ...

    @abstractmethod
    async def get_daily(self, latitude: float, longitude: float, days: int = 14) -> tuple[list[ProviderDaily], datetime]: ...

    @abstractmethod
    async def get_air_quality(self, latitude: float, longitude: float) -> tuple[ProviderAirQuality | None, datetime]: ...

    @abstractmethod
    async def geocode(self, query: str, limit: int = 8) -> list[ProviderLocation]: ...

    @abstractmethod
    async def reverse_geocode(self, latitude: float, longitude: float) -> ProviderLocation: ...

    @abstractmethod
    async def get_history(self, latitude: float, longitude: float, start_date: str, end_date: str) -> tuple[list[ProviderHourly], list[ProviderDaily], datetime]: ...

    @abstractmethod
    async def get_batch_values(self, points: list[tuple[float, float]], variable: str) -> tuple[list[float | None], datetime]: ...

    async def aclose(self) -> None:
        return None


_WMO: dict[int, str] = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Foggy', 48: 'Depositing rime fog',
    51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
    56: 'Light freezing drizzle', 57: 'Dense freezing drizzle',
    61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    66: 'Light freezing rain', 67: 'Heavy freezing rain',
    71: 'Slight snowfall', 73: 'Moderate snowfall', 75: 'Heavy snowfall', 77: 'Snow grains',
    80: 'Slight rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers',
    85: 'Slight snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail',
}


def condition_label(code: int | None) -> str:
    return _WMO.get(code, 'Unknown conditions') if code is not None else 'Unknown conditions'
