"""Deterministic weather provider for local smoke tests and browser E2E runs.

All values below are explicit test fixtures. This module is never imported by the
production application entry point.
"""
from __future__ import annotations

from datetime import datetime, timedelta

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

class FakeProvider(WeatherProvider):
    """Deterministic provider fixture. All values are explicit test inputs, never random."""

    name = 'Open-Meteo'
    url = 'https://open-meteo.com/'

    def __init__(self, *, fail: bool = False) -> None:
        self.fail = fail
        self.calls = 0
        self.now = datetime(2026, 11, 27, 10, 0)

    def _raise(self) -> None:
        from app.providers.base import ProviderError
        if self.fail:
            raise ProviderError('Provider is unavailable')

    async def get_snapshot(self, latitude: float, longitude: float, hours: int = 48, days: int = 14) -> ProviderSnapshot:
        self.calls += 1
        self._raise()
        current = ProviderCurrent(
            time=self.now,
            temperature=28.5,
            apparent_temperature=30.2,
            humidity=72,
            wind_speed=18.5,
            wind_direction=230,
            pressure=1011.2,
            visibility=10.0,
            cloud_cover=40,
            uv_index=6.4,
            dew_point=23.1,
            weather_code=61,
            condition=condition_label(61),
            is_day=True,
            precipitation=0.4,
            sunrise=self.now.replace(hour=6),
            sunset=self.now.replace(hour=18),
        )
        hourly = [
            ProviderHourly(
                time=self.now + timedelta(hours=i),
                temperature=28.5 - i * 0.1,
                apparent_temperature=30.2 - i * 0.1,
                precipitation_probability=min(90, 20 + i * 2),
                precipitation=0.4 if i < 3 else 0.0,
                wind_speed=18.5 + i,
                wind_direction=230,
                humidity=72,
                uv_index=6.4 if i < 6 else 0.5,
                cloud_cover=40,
                visibility=10.0,
                weather_code=61,
            )
            for i in range(48)
        ]
        daily = [
            ProviderDaily(
                date=self.now.replace(hour=0) + timedelta(days=i),
                temperature_max=31.0 - i * 0.2,
                temperature_min=24.0 - i * 0.1,
                precipitation_probability=min(95, 30 + i * 4),
                precipitation=2.5 + i * 0.2,
                wind_speed=20.0 + i,
                uv_index=7.2,
                weather_code=61 if i == 0 else 2,
                sunrise=self.now.replace(hour=6),
                sunset=self.now.replace(hour=18),
            )
            for i in range(16)
        ]
        air = ProviderAirQuality(
            time=self.now,
            european_aqi=52.0,
            us_aqi=64.0,
            pm2_5=12.4,
            pm10=21.0,
            carbon_monoxide=210.0,
            nitrogen_dioxide=18.0,
            ozone=44.0,
            sulphur_dioxide=5.0,
        )
        return ProviderSnapshot(current=current, hourly=hourly[:hours], daily=daily[:days], air_quality=air, updated_at=self.now)

    async def get_hourly(self, latitude: float, longitude: float, hours: int = 48):
        snapshot = await self.get_snapshot(latitude, longitude, hours=hours, days=1)
        return snapshot.hourly[:hours], snapshot.updated_at

    async def get_daily(self, latitude: float, longitude: float, days: int = 14):
        snapshot = await self.get_snapshot(latitude, longitude, hours=1, days=days)
        return snapshot.daily[:days], snapshot.updated_at

    async def get_air_quality(self, latitude: float, longitude: float):
        self._raise()
        snapshot = await self.get_snapshot(latitude, longitude, hours=1, days=1)
        return snapshot.air_quality, snapshot.updated_at

    async def geocode(self, query: str, limit: int = 8):
        self._raise()
        return [ProviderLocation(name=query.title(), country='Sri Lanka', admin1='Western Province', latitude=6.9271, longitude=79.8612, timezone='Asia/Colombo')]

    async def reverse_geocode(self, latitude: float, longitude: float):
        self._raise()
        return ProviderLocation(name='Colombo', country='Sri Lanka', admin1='Western Province', latitude=latitude, longitude=longitude, timezone='Asia/Colombo')

    async def get_history(self, latitude: float, longitude: float, start_date: str, end_date: str):
        snapshot = await self.get_snapshot(latitude, longitude, hours=48, days=14)
        return snapshot.hourly[:24], snapshot.daily[:7], snapshot.updated_at

    async def get_batch_values(self, points: list[tuple[float, float]], variable: str):
        self._raise()
        values = {'temperature': 28.5, 'precipitation': 0.4, 'wind': 18.5, 'cloud': 40}
        return [values.get(variable, 0.0) for _ in points], self.now
