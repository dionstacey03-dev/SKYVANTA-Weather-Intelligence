from __future__ import annotations

import asyncio
from datetime import date, datetime, timezone
from typing import Any, Awaitable, Callable, TypeVar

import httpx
from pydantic import BaseModel

from app.core.cache import CacheBackend, get_cache
from app.core.config import settings
from app.core.errors import ServiceError
from app.core.logging import get_logger
from app.providers.base import (
    ProviderAirQuality,
    ProviderCurrent,
    ProviderDaily,
    ProviderError,
    ProviderHourly,
    ProviderLocation,
    ProviderSnapshot,
    WeatherProvider,
    condition_label,
)
from app.providers.registry import get_weather_provider
from app.schemas.weather import (
    AirQualityOut,
    CompareLocationIn,
    CompareOut,
    CurrentOut,
    DailyOut,
    DailyResponseOut,
    DataSourceOut,
    HistoricalResponseOut,
    HourlyOut,
    HourlyResponseOut,
    LocationOut,
    MapPointsOut,
    MapPointOut,
    TravelResponseOut,
    TravelIn,
    TravelPointOut,
    WeatherBundleOut,
)

logger = get_logger(__name__)
T = TypeVar('T', bound=BaseModel)


def _round_coord(value: float) -> str:
    return f'{value:.4f}'


def location_from_provider(location: ProviderLocation) -> LocationOut:
    return LocationOut(
        name=location.name,
        country=location.country,
        admin1=location.admin1,
        latitude=location.latitude,
        longitude=location.longitude,
        timezone=location.timezone,
        elevation=location.elevation,
        country_code=location.country_code,
    )


def _source(provider: WeatherProvider, updated_at: datetime, stale: bool = False) -> DataSourceOut:
    return DataSourceOut(provider=provider.name, url=provider.url or None, updated_at=updated_at, stale=stale)


def _mark_stale(model: BaseModel) -> None:
    """Mark a cached response as stale at every level the UI inspects."""
    if hasattr(model, 'stale'):
        model.stale = True  # type: ignore[attr-defined]
    source = getattr(model, 'source', None)
    if isinstance(source, DataSourceOut):
        source.stale = True
    current = getattr(model, 'current', None)
    if isinstance(current, CurrentOut) and current.source:
        current.source.stale = True
    air = getattr(model, 'air_quality', None)
    if isinstance(air, AirQualityOut) and air.source:
        air.source.stale = True


class WeatherService:
    """Single entry point for weather data with TTL caching and stale fallback."""

    def __init__(self, provider: WeatherProvider | None = None, cache: CacheBackend | None = None) -> None:
        self.provider = provider or get_weather_provider()
        self.cache = cache or get_cache()
        self.ttl = settings.cache_ttl_seconds

    async def close(self) -> None:
        await self.provider.aclose()

    async def _cached_model(
        self,
        key: str,
        model_type: type[T],
        fetch: Callable[[], Awaitable[T]],
        ttl: int | None = None,
    ) -> T:
        cached = await self.cache.get(key)
        try:
            fresh = await fetch()
        except ProviderError as exc:
            if cached:
                logger.warning('serving_stale_cache', key=key, reason=exc.message)
                stale = model_type.model_validate(cached)
                _mark_stale(stale)
                return stale
            raise ServiceError(
                'Live weather data is temporarily unavailable. Please try again shortly.',
                503,
                'provider_unavailable',
            ) from exc
        except Exception as exc:
            logger.exception('weather_service_unexpected', key=key, error_type=type(exc).__name__)
            raise ServiceError('Weather data could not be prepared.', 500, 'weather_error') from exc

        await self.cache.set(key, fresh.model_dump(mode='json'), ttl if ttl is not None else self.ttl)
        return fresh

    async def resolve_location(self, latitude: float, longitude: float) -> LocationOut:
        key = f'skyvanta:location:{_round_coord(latitude)}:{_round_coord(longitude)}'
        cached = await self.cache.get(key)
        if cached:
            return LocationOut.model_validate(cached)
        try:
            found = await self.provider.reverse_geocode(latitude, longitude)
        except ProviderError:
            found = ProviderLocation(
                name=f'{latitude:.4f}, {longitude:.4f}',
                country='Coordinates',
                latitude=latitude,
                longitude=longitude,
            )
        result = location_from_provider(found)
        await self.cache.set(key, result.model_dump(mode='json'), 86_400)
        return result

    @staticmethod
    def _current_out(current: ProviderCurrent, source: DataSourceOut) -> CurrentOut:
        return CurrentOut(
            time=current.time,
            temperature=current.temperature,
            apparent_temperature=current.apparent_temperature,
            humidity=current.humidity,
            wind_speed=current.wind_speed,
            wind_direction=current.wind_direction,
            pressure=current.pressure,
            visibility=current.visibility,
            cloud_cover=current.cloud_cover,
            uv_index=current.uv_index,
            dew_point=current.dew_point,
            weather_code=current.weather_code,
            condition=condition_label(current.weather_code),
            is_day=current.is_day,
            precipitation=current.precipitation,
            sunrise=current.sunrise,
            sunset=current.sunset,
            source=source,
        )

    @staticmethod
    def _hourly_out(item: ProviderHourly) -> HourlyOut:
        return HourlyOut(
            time=item.time,
            temperature=item.temperature,
            apparent_temperature=item.apparent_temperature,
            precipitation_probability=item.precipitation_probability,
            precipitation=item.precipitation,
            wind_speed=item.wind_speed,
            wind_direction=item.wind_direction,
            humidity=item.humidity,
            uv_index=item.uv_index,
            cloud_cover=item.cloud_cover,
            weather_code=item.weather_code,
        )

    @staticmethod
    def _daily_out(item: ProviderDaily) -> DailyOut:
        return DailyOut(
            date=item.date.date() if isinstance(item.date, datetime) else item.date,
            temperature_max=item.temperature_max,
            temperature_min=item.temperature_min,
            precipitation_probability=item.precipitation_probability,
            precipitation=item.precipitation,
            wind_speed=item.wind_speed,
            uv_index=item.uv_index,
            weather_code=item.weather_code,
            sunrise=item.sunrise,
            sunset=item.sunset,
        )

    def _air_out(self, air: ProviderAirQuality | None, source: DataSourceOut) -> AirQualityOut | None:
        if air is None:
            return None
        return AirQualityOut(
            time=air.time,
            european_aqi=air.european_aqi,
            us_aqi=air.us_aqi,
            pm2_5=air.pm2_5,
            pm10=air.pm10,
            carbon_monoxide=air.carbon_monoxide,
            nitrogen_dioxide=air.nitrogen_dioxide,
            ozone=air.ozone,
            sulphur_dioxide=air.sulphur_dioxide,
            source=source,
        )

    async def get_bundle(self, latitude: float, longitude: float, hours: int = 24, days: int = 7) -> WeatherBundleOut:
        key = f'skyvanta:bundle:{_round_coord(latitude)}:{_round_coord(longitude)}:{hours}:{days}'

        async def build() -> WeatherBundleOut:
            snapshot, location = await asyncio.gather(
                self.provider.get_snapshot(latitude, longitude, hours=hours, days=days),
                self.resolve_location(latitude, longitude),
            )
            source = _source(self.provider, snapshot.updated_at)
            return WeatherBundleOut(
                location=location,
                current=self._current_out(snapshot.current, source),
                hourly=[self._hourly_out(item) for item in snapshot.hourly[:hours]],
                daily=[self._daily_out(item) for item in snapshot.daily[:days]],
                air_quality=self._air_out(snapshot.air_quality, source),
                source=source,
                generated_at=datetime.now(timezone.utc),
                stale=False,
            )

        return await self._cached_model(key, WeatherBundleOut, build)

    async def get_hourly(self, latitude: float, longitude: float, hours: int = 48) -> HourlyResponseOut:
        key = f'skyvanta:hourly:{_round_coord(latitude)}:{_round_coord(longitude)}:{hours}'

        async def build() -> HourlyResponseOut:
            points, updated_at = await self.provider.get_hourly(latitude, longitude, hours)
            location = await self.resolve_location(latitude, longitude)
            return HourlyResponseOut(
                location=location,
                hourly=[self._hourly_out(item) for item in points[:hours]],
                source=_source(self.provider, updated_at),
                stale=False,
            )

        return await self._cached_model(key, HourlyResponseOut, build)

    async def get_daily(self, latitude: float, longitude: float, days: int = 14) -> DailyResponseOut:
        key = f'skyvanta:daily:{_round_coord(latitude)}:{_round_coord(longitude)}:{days}'

        async def build() -> DailyResponseOut:
            points, updated_at = await self.provider.get_daily(latitude, longitude, days)
            location = await self.resolve_location(latitude, longitude)
            return DailyResponseOut(
                location=location,
                daily=[self._daily_out(item) for item in points[:days]],
                source=_source(self.provider, updated_at),
                stale=False,
            )

        return await self._cached_model(key, DailyResponseOut, build)

    async def get_air_quality(self, latitude: float, longitude: float) -> AirQualityOut | None:
        key = f'skyvanta:air:{_round_coord(latitude)}:{_round_coord(longitude)}'

        async def build() -> AirQualityOut:
            air, updated_at = await self.provider.get_air_quality(latitude, longitude)
            if air is None:
                # A sentinel response keeps "unavailable" distinguishable from a fetch failure.
                return AirQualityOut(time=updated_at, source=_source(self.provider, updated_at))
            return self._air_out(air, _source(self.provider, updated_at)) or AirQualityOut(
                time=updated_at, source=_source(self.provider, updated_at)
            )

        result = await self._cached_model(key, AirQualityOut, build)
        if result.source.stale:
            return result
        if result.european_aqi is None and result.us_aqi is None and all(
            value is None for value in [result.pm2_5, result.pm10, result.carbon_monoxide, result.nitrogen_dioxide, result.ozone, result.sulphur_dioxide]
        ):
            return None
        return result

    async def get_history(self, latitude: float, longitude: float, start_date: date, end_date: date) -> HistoricalResponseOut:
        key = f'skyvanta:history:{_round_coord(latitude)}:{_round_coord(longitude)}:{start_date}:{end_date}'

        async def build() -> HistoricalResponseOut:
            hourly, daily, updated_at = await self.provider.get_history(
                latitude, longitude, start_date.isoformat(), end_date.isoformat()
            )
            location = await self.resolve_location(latitude, longitude)
            return HistoricalResponseOut(
                location=location,
                start_date=start_date,
                end_date=end_date,
                hourly=[self._hourly_out(item) for item in hourly],
                daily=[self._daily_out(item) for item in daily],
                source=_source(self.provider, updated_at),
                stale=False,
            )

        return await self._cached_model(key, HistoricalResponseOut, build, ttl=3600)

    async def compare(self, locations: list[CompareLocationIn]) -> list[CompareOut]:
        async def one(item: CompareLocationIn) -> CompareOut:
            location = LocationOut(
                name=item.name,
                country=item.country,
                admin1=item.admin1,
                latitude=item.latitude,
                longitude=item.longitude,
                timezone=item.timezone,
            )
            try:
                snapshot = await self.provider.get_snapshot(item.latitude, item.longitude, hours=1, days=1)
            except ProviderError as exc:
                return CompareOut(location=location, current=None, error=exc.message)
            return CompareOut(
                location=location,
                current=self._current_out(snapshot.current, _source(self.provider, snapshot.updated_at)),
                error=None,
            )

        return list(await asyncio.gather(*(one(item) for item in locations)))

    async def travel(self, payload: TravelIn) -> TravelResponseOut:
        daily_response = await self.get_daily(
            payload.destination.latitude, payload.destination.longitude, days=16
        )
        rows = [row for row in daily_response.daily if payload.start_date <= row.date <= payload.end_date]
        last_date = max((row.date for row in daily_response.daily), default=None)
        within = last_date is not None and payload.end_date <= last_date
        destination = LocationOut(
            name=payload.destination_name or f'{payload.destination.latitude:.4f}, {payload.destination.longitude:.4f}',
            country='',
            latitude=payload.destination.latitude,
            longitude=payload.destination.longitude,
        )
        if not payload.destination_name:
            destination = await self.resolve_location(payload.destination.latitude, payload.destination.longitude)

        note = (
            'Values are daily model samples from the Open-Meteo forecast. Days outside the available forecast horizon are omitted rather than estimated.'
            if within
            else 'Some requested dates fall outside the available 16-day forecast horizon and have no values. Check closer to departure.'
        )
        return TravelResponseOut(
            destination=destination,
            start_date=payload.start_date,
            end_date=payload.end_date,
            points=[
                TravelPointOut(
                    date=row.date,
                    temperature_max=row.temperature_max,
                    temperature_min=row.temperature_min,
                    precipitation_probability=row.precipitation_probability,
                    precipitation=row.precipitation,
                    weather_code=row.weather_code,
                )
                for row in rows
            ],
            within_forecast_range=within,
            note=note,
            source=daily_response.source,
        )

    async def map_points(
        self,
        north: float,
        south: float,
        east: float,
        west: float,
        layer: str,
    ) -> MapPointsOut:
        allowed = {'temperature', 'precipitation', 'wind', 'cloud'}
        if layer not in allowed:
            raise ServiceError('Unsupported map layer.', 422, 'invalid_layer')
        steps = 8
        lat_step = (north - south) / (steps - 1)
        lon_step = (east - west) / (steps - 1)
        points: list[tuple[float, float]] = [
            (round(south + row * lat_step, 4), round(west + col * lon_step, 4))
            for row in range(steps)
            for col in range(steps)
        ]
        key = f'skyvanta:map:{north:.2f}:{south:.2f}:{east:.2f}:{west:.2f}:{layer}'
        cached = await self.cache.get(key)
        try:
            values, updated_at = await self.provider.get_batch_values(points, layer)
        except ProviderError as exc:
            if cached:
                logger.warning('serving_stale_cache', key=key, reason=exc.message)
                cached_values = cached.get('values') or []
                return MapPointsOut(
                    points=[
                        MapPointOut(latitude=lat, longitude=lon, value=value)
                        for (lat, lon), value in zip(points, cached_values)
                    ],
                    layer=layer,
                    source=self.provider.name,
                    stale=True,
                    note=f'Cached {len(points)} discrete grid samples from {self.provider.name}; not radar imagery.',
                )
            raise ServiceError(
                'Live map data is temporarily unavailable. Please try again shortly.',
                503,
                'provider_unavailable',
            ) from exc
        await self.cache.set(
            key,
            {'updated_at': updated_at.isoformat(), 'values': values},
            self.ttl,
        )
        return MapPointsOut(
            points=[
                MapPointOut(latitude=lat, longitude=lon, value=value)
                for (lat, lon), value in zip(points, values)
            ],
            layer=layer,
            source=self.provider.name,
            note=f'{len(points)} discrete grid samples from {self.provider.name}; not radar imagery.',
        )

    async def radar_status(self) -> dict[str, Any]:
        if not settings.rainviewer_api_key:
            return {
                'available': False,
                'reason': 'Radar imagery is not configured. Configure RAINVIEWER_API_KEY to enable genuine radar tiles.',
            }
        key = 'skyvanta:radar:status'
        cached = await self.cache.get(key)
        if cached:
            return cached
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                response = await client.get('https://api.rainviewer.com/public/weather-maps.json')
                response.raise_for_status()
                payload = response.json()
            frames = payload.get('radar', {}).get('past', [])
            if not frames:
                return {'available': False, 'reason': 'Radar provider returned no recent frames.'}
            path = frames[-1].get('path')
            if not path:
                return {'available': False, 'reason': 'Radar provider returned no usable tile path.'}
            result = {
                'available': True,
                'tile_url': f'https://tilecache.rainviewer.com{path}/256/{{z}}/{{x}}/{{y}}/2/1_1.png',
                'attribution': 'Radar imagery &copy; <a href="https://www.rainviewer.com/api.html">RainViewer</a>',
            }
            await self.cache.set(key, result, 600)
            return result
        except Exception as exc:
            logger.debug('radar_status_failed', error=str(exc))
            return {'available': False, 'reason': 'Radar provider is unavailable right now.'}


_service: WeatherService | None = None


def get_weather_service() -> WeatherService:
    global _service
    if _service is None:
        _service = WeatherService()
    return _service


def reset_weather_service() -> None:
    global _service
    _service = None
