from __future__ import annotations

import asyncio
import math
from datetime import datetime, timezone
from typing import Any

import httpx

from app.core.config import settings
from app.core.logging import get_logger
from app.providers.base import (
    ProviderAirQuality,
    ProviderCurrent,
    ProviderDaily,
    ProviderError,
    ProviderHourly,
    ProviderLocation,
    ProviderRateLimit,
    ProviderSnapshot,
    ProviderTimeout,
    ProviderValidationError,
    WeatherProvider,
    condition_label,
)

logger = get_logger(__name__)

FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive'
GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search'
REVERSE_URL = 'https://geocoding-api.open-meteo.com/v1/reverse'
AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality'

CURRENT_VARS = [
    'temperature_2m', 'relative_humidity_2m', 'apparent_temperature', 'is_day',
    'precipitation', 'weather_code', 'cloud_cover', 'pressure_msl',
    'wind_speed_10m', 'wind_direction_10m', 'dew_point_2m',
]
HOURLY_VARS = [
    'temperature_2m', 'relative_humidity_2m', 'apparent_temperature',
    'precipitation_probability', 'precipitation', 'weather_code',
    'wind_speed_10m', 'wind_direction_10m', 'cloud_cover', 'uv_index', 'visibility',
]
DAILY_VARS = [
    'weather_code', 'temperature_2m_max', 'temperature_2m_min',
    'precipitation_sum', 'precipitation_probability_max', 'wind_speed_10m_max',
    'uv_index_max', 'sunrise', 'sunset',
]
AIR_VARS = [
    'european_aqi', 'us_aqi', 'pm2_5', 'pm10', 'carbon_monoxide',
    'nitrogen_dioxide', 'ozone', 'sulphur_dioxide',
]

BATCH_VARIABLES = {
    'temperature': 'temperature_2m',
    'precipitation': 'precipitation',
    'wind': 'wind_speed_10m',
    'cloud': 'cloud_cover',
}


def _number(value: Any) -> float | None:
    try:
        result = float(value)
    except (TypeError, ValueError):
        return None
    return result if math.isfinite(result) else None


def _integer(value: Any) -> int | None:
    number = _number(value)
    return int(number) if number is not None else None


class OpenMeteoProvider(WeatherProvider):
    name = 'Open-Meteo'
    url = 'https://open-meteo.com/'

    def __init__(self) -> None:
        self._client: httpx.AsyncClient | None = None
        self.timeout = settings.provider_timeout_seconds
        self.retries = settings.provider_retries

    @property
    def client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                headers={'User-Agent': 'SKYVANTA Weather Intelligence/1.0', 'Accept': 'application/json'},
                timeout=self.timeout,
                follow_redirects=True,
            )
        return self._client

    async def aclose(self) -> None:
        if self._client and not self._client.is_closed:
            await self._client.aclose()

    async def _request(self, url: str, params: dict[str, Any], *, allow_list: bool = False) -> Any:
        last_error: ProviderError | None = None
        for attempt in range(self.retries + 1):
            try:
                response = await self.client.get(url, params=params)
            except httpx.TimeoutException:
                last_error = ProviderTimeout()
            except httpx.RequestError:
                last_error = ProviderError('Weather provider is currently unreachable', 503, True)
            else:
                if response.status_code == 429:
                    try:
                        retry_after = float(response.headers.get('Retry-After', '1'))
                    except ValueError:
                        retry_after = 1.0
                    last_error = ProviderRateLimit(retry_after=min(retry_after, 5.0))
                elif response.status_code >= 500:
                    last_error = ProviderError('Weather provider is temporarily unavailable', 502, True)
                elif response.status_code >= 400:
                    raise ProviderError('Weather provider rejected the request', 502, False)
                else:
                    try:
                        payload = response.json()
                    except ValueError as exc:
                        raise ProviderValidationError() from exc
                    if not isinstance(payload, dict) and not (allow_list and isinstance(payload, list)):
                        raise ProviderValidationError()
                    if isinstance(payload, dict) and payload.get('error'):
                        raise ProviderError(str(payload['error'])[:200], 502, False)
                    return payload

            assert last_error is not None
            if attempt >= self.retries or not last_error.retryable:
                raise last_error
            delay = min(0.5 * (2 ** attempt), 3.0)
            if isinstance(last_error, ProviderRateLimit):
                delay = max(delay, last_error.retry_after)
            logger.debug('provider_retry', attempt=attempt + 1, delay=delay, reason=last_error.message)
            await asyncio.sleep(delay)
        raise last_error or ProviderError('Weather provider request failed')

    @staticmethod
    def _group(payload: dict[str, Any], name: str) -> dict[str, Any]:
        group = payload.get(name)
        # Forecast current time is a scalar timestamp; hourly/daily groups use arrays.
        if not isinstance(group, dict) or not isinstance(group.get('time'), (str, list)):
            raise ProviderValidationError(f'Provider response missing {name} time series')
        return group

    @staticmethod
    def _at(group: dict[str, Any], variable: str, index: int) -> Any:
        values = group.get(variable)
        if isinstance(values, list) and index < len(values):
            return values[index]
        return None

    def _forecast_params(self, hours: int, days: int) -> dict[str, Any]:
        return {
            'latitude': None,
            'longitude': None,
            'current': ','.join(CURRENT_VARS),
            'hourly': ','.join(HOURLY_VARS),
            'daily': ','.join(DAILY_VARS),
            'timezone': 'auto',
            'forecast_days': min(max(days, 1), 16),
            'past_hours': 1,
            'wind_speed_unit': 'kmh',
            'temperature_unit': 'celsius',
            'precipitation_unit': 'mm',
        }

    async def get_snapshot(self, latitude: float, longitude: float, hours: int = 48, days: int = 14) -> ProviderSnapshot:
        params = self._forecast_params(hours, days)
        params['latitude'] = latitude
        params['longitude'] = longitude
        payload = await self._request(FORECAST_URL, params)
        current_group = self._group(payload, 'current')
        hourly_group = self._group(payload, 'hourly')
        daily_group = self._group(payload, 'daily')

        hourly_times = [str(item) for item in hourly_group['time']]
        uv_index = None
        visibility = None
        if current_group.get('time') in hourly_times:
            current_index = hourly_times.index(str(current_group['time']))
            uv_index = _number(self._at(hourly_group, 'uv_index', current_index))
            visibility = _number(self._at(hourly_group, 'visibility', current_index))

        temp = _number(current_group.get('temperature_2m'))
        if temp is None:
            raise ProviderValidationError('Provider returned no current temperature')
        code = _integer(current_group.get('weather_code'))
        current = ProviderCurrent(
            time=current_group['time'],
            temperature=temp,
            apparent_temperature=_number(current_group.get('apparent_temperature')),
            humidity=_number(current_group.get('relative_humidity_2m')),
            wind_speed=_number(current_group.get('wind_speed_10m')),
            wind_direction=_number(current_group.get('wind_direction_10m')),
            pressure=_number(current_group.get('pressure_msl')),
            visibility=visibility,
            cloud_cover=_number(current_group.get('cloud_cover')),
            uv_index=uv_index,
            dew_point=_number(current_group.get('dew_point_2m')),
            weather_code=code,
            condition=condition_label(code),
            is_day=bool(current_group.get('is_day', 1)),
            precipitation=_number(current_group.get('precipitation')) or 0.0,
        )

        hourly: list[ProviderHourly] = []
        for index, time in enumerate(hourly_times):
            value = _number(self._at(hourly_group, 'temperature_2m', index))
            if value is None:
                continue
            hourly.append(ProviderHourly(
                time=time,
                temperature=value,
                apparent_temperature=_number(self._at(hourly_group, 'apparent_temperature', index)),
                precipitation_probability=_number(self._at(hourly_group, 'precipitation_probability', index)),
                precipitation=_number(self._at(hourly_group, 'precipitation', index)),
                wind_speed=_number(self._at(hourly_group, 'wind_speed_10m', index)),
                wind_direction=_number(self._at(hourly_group, 'wind_direction_10m', index)),
                humidity=_number(self._at(hourly_group, 'relative_humidity_2m', index)),
                uv_index=_number(self._at(hourly_group, 'uv_index', index)),
                cloud_cover=_number(self._at(hourly_group, 'cloud_cover', index)),
                visibility=_number(self._at(hourly_group, 'visibility', index)),
                weather_code=_integer(self._at(hourly_group, 'weather_code', index)),
            ))

        daily: list[ProviderDaily] = []
        for index, day in enumerate(daily_group['time']):
            high = _number(self._at(daily_group, 'temperature_2m_max', index))
            low = _number(self._at(daily_group, 'temperature_2m_min', index))
            if high is None or low is None:
                continue
            daily.append(ProviderDaily(
                date=f'{day}T00:00:00',
                temperature_max=high,
                temperature_min=low,
                precipitation_probability=_number(self._at(daily_group, 'precipitation_probability_max', index)),
                precipitation=_number(self._at(daily_group, 'precipitation_sum', index)),
                wind_speed=_number(self._at(daily_group, 'wind_speed_10m_max', index)),
                uv_index=_number(self._at(daily_group, 'uv_index_max', index)),
                weather_code=_integer(self._at(daily_group, 'weather_code', index)),
                sunrise=self._at(daily_group, 'sunrise', index),
                sunset=self._at(daily_group, 'sunset', index),
            ))

        if current.sunrise is None and daily:
            current.sunrise = daily[0].sunrise
            current.sunset = daily[0].sunset

        air = None
        try:
            air, _ = await self.get_air_quality(latitude, longitude)
        except ProviderError as exc:
            logger.debug('air_quality_unavailable', reason=exc.message)

        return ProviderSnapshot(
            current=current,
            hourly=hourly,
            daily=daily,
            air_quality=air,
            updated_at=datetime.now(timezone.utc),
        )

    async def get_hourly(self, latitude: float, longitude: float, hours: int = 48) -> tuple[list[ProviderHourly], datetime]:
        snapshot = await self.get_snapshot(latitude, longitude, hours=hours, days=1)
        return snapshot.hourly[:hours], snapshot.updated_at

    async def get_daily(self, latitude: float, longitude: float, days: int = 14) -> tuple[list[ProviderDaily], datetime]:
        snapshot = await self.get_snapshot(latitude, longitude, hours=1, days=days)
        return snapshot.daily[:days], snapshot.updated_at

    async def get_air_quality(self, latitude: float, longitude: float) -> tuple[ProviderAirQuality | None, datetime]:
        payload = await self._request(AIR_URL, {
            'latitude': latitude,
            'longitude': longitude,
            'current': ','.join(AIR_VARS),
            'timezone': 'auto',
        })
        group = self._group(payload, 'current')
        if not group.get('time'):
            return None, datetime.now(timezone.utc)
        return ProviderAirQuality(
            time=group['time'],
            european_aqi=_number(group.get('european_aqi')),
            us_aqi=_number(group.get('us_aqi')),
            pm2_5=_number(group.get('pm2_5')),
            pm10=_number(group.get('pm10')),
            carbon_monoxide=_number(group.get('carbon_monoxide')),
            nitrogen_dioxide=_number(group.get('nitrogen_dioxide')),
            ozone=_number(group.get('ozone')),
            sulphur_dioxide=_number(group.get('sulphur_dioxide')),
        ), datetime.now(timezone.utc)

    async def geocode(self, query: str, limit: int = 8) -> list[ProviderLocation]:
        payload = await self._request(GEOCODE_URL, {
            'name': query,
            'count': min(max(limit, 1), 20),
            'language': 'en',
            'format': 'json',
        })
        results = payload.get('results') or []
        if not isinstance(results, list):
            raise ProviderValidationError('Unexpected geocoding response')
        return [ProviderLocation(
            name=str(item.get('name', '')),
            country=str(item.get('country', '')),
            admin1=item.get('admin1'),
            latitude=float(item['latitude']),
            longitude=float(item['longitude']),
            timezone=item.get('timezone'),
            elevation=_number(item.get('elevation')),
            country_code=item.get('country_code'),
        ) for item in results if item.get('latitude') is not None and item.get('longitude') is not None]

    async def reverse_geocode(self, latitude: float, longitude: float) -> ProviderLocation:
        try:
            payload = await self._request(REVERSE_URL, {
                'latitude': latitude,
                'longitude': longitude,
                'count': 1,
                'language': 'en',
                'format': 'json',
            })
            results = payload.get('results') or []
            if results and isinstance(results, list):
                item = results[0]
                return ProviderLocation(
                    name=str(item.get('name', f'{latitude:.3f}, {longitude:.3f}')),
                    country=str(item.get('country', '')),
                    admin1=item.get('admin1'),
                    latitude=latitude,
                    longitude=longitude,
                    timezone=item.get('timezone'),
                    country_code=item.get('country_code'),
                )
        except ProviderError as exc:
            logger.debug('reverse_geocode_unavailable', reason=exc.message)
        return ProviderLocation(
            name=f'{latitude:.3f}, {longitude:.3f}',
            country='Coordinates',
            latitude=latitude,
            longitude=longitude,
        )

    async def get_history(self, latitude: float, longitude: float, start_date: str, end_date: str) -> tuple[list[ProviderHourly], list[ProviderDaily], datetime]:
        payload = await self._request(ARCHIVE_URL, {
            'latitude': latitude,
            'longitude': longitude,
            'start_date': start_date,
            'end_date': end_date,
            'hourly': 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code',
            'daily': 'temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,weather_code,sunrise,sunset',
            'timezone': 'auto',
            'temperature_unit': 'celsius',
            'precipitation_unit': 'mm',
            'wind_speed_unit': 'kmh',
        })
        hourly_group = self._group(payload, 'hourly')
        daily_group = self._group(payload, 'daily')

        hourly: list[ProviderHourly] = []
        for index, time in enumerate(hourly_group['time']):
            value = _number(self._at(hourly_group, 'temperature_2m', index))
            if value is None:
                continue
            hourly.append(ProviderHourly(
                time=time,
                temperature=value,
                humidity=_number(self._at(hourly_group, 'relative_humidity_2m', index)),
                precipitation=_number(self._at(hourly_group, 'precipitation', index)),
                wind_speed=_number(self._at(hourly_group, 'wind_speed_10m', index)),
                weather_code=_integer(self._at(hourly_group, 'weather_code', index)),
            ))

        daily: list[ProviderDaily] = []
        for index, day in enumerate(daily_group['time']):
            high = _number(self._at(daily_group, 'temperature_2m_max', index))
            low = _number(self._at(daily_group, 'temperature_2m_min', index))
            if high is None or low is None:
                continue
            daily.append(ProviderDaily(
                date=f'{day}T00:00:00',
                temperature_max=high,
                temperature_min=low,
                precipitation=_number(self._at(daily_group, 'precipitation_sum', index)),
                wind_speed=_number(self._at(daily_group, 'wind_speed_10m_max', index)),
                weather_code=_integer(self._at(daily_group, 'weather_code', index)),
                sunrise=self._at(daily_group, 'sunrise', index),
                sunset=self._at(daily_group, 'sunset', index),
            ))
        return hourly, daily, datetime.now(timezone.utc)

    async def get_batch_values(self, points: list[tuple[float, float]], variable: str) -> tuple[list[float | None], datetime]:
        api_variable = BATCH_VARIABLES.get(variable)
        if api_variable is None:
            raise ProviderValidationError(f'Unsupported map variable: {variable}')
        if not points:
            return [], datetime.now(timezone.utc)
        payload = await self._request(FORECAST_URL, {
            'latitude': ','.join(str(lat) for lat, _ in points),
            'longitude': ','.join(str(lon) for _, lon in points),
            'current': api_variable,
            'timezone': 'auto',
        }, allow_list=True)
        entries = payload if isinstance(payload, list) else [payload]
        values: list[float | None] = []
        for entry in entries:
            group = entry.get('current') if isinstance(entry, dict) else None
            values.append(_number(group.get(api_variable)) if isinstance(group, dict) else None)
        while len(values) < len(points):
            values.append(None)
        return values[:len(points)], datetime.now(timezone.utc)
