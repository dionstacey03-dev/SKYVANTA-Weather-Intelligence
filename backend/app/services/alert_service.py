from __future__ import annotations

from datetime import datetime, timezone

from app.providers.base import condition_label
from app.schemas.weather import AlertOut, AlertResponseOut, DataSourceOut
from app.services.weather_service import WeatherService, get_weather_service


class AlertService:
    """Threshold interpretation of provider data. Never claims official warnings."""

    def __init__(self, weather: WeatherService | None = None) -> None:
        self.weather = weather or get_weather_service()

    async def alerts(self, latitude: float, longitude: float, preferences: dict | None = None) -> AlertResponseOut:
        bundle = await self.weather.get_bundle(latitude, longitude, hours=24, days=2)
        prefs = preferences or {}
        now = datetime.now(timezone.utc)
        source = DataSourceOut(
            provider=self.weather.provider.name,
            url=self.weather.provider.url or None,
            updated_at=bundle.source.updated_at,
            stale=bundle.stale,
        )
        result: list[AlertOut] = []

        def add(kind: str, severity: str, title: str, description: str) -> None:
            result.append(AlertOut(
                id=f'{kind}-{bundle.location.latitude:.4f}-{bundle.location.longitude:.4f}',
                location_name=bundle.location.name,
                kind=kind,
                severity=severity,
                title=title,
                description=description,
                source_type='derived',
                source_name=f'{self.weather.provider.name} threshold interpretation',
                issued_at=now,
                expires_at=None,
                is_read=False,
            ))

        rain_enabled = bool(prefs.get('alert_heavy_rain', True))
        wind_enabled = bool(prefs.get('alert_strong_wind', True))
        heat_enabled = bool(prefs.get('alert_high_temperature', True))
        uv_enabled = bool(prefs.get('alert_high_uv', True))
        air_enabled = bool(prefs.get('alert_poor_air', True))
        rain_threshold = float(prefs.get('rain_threshold_mm', 20.0))
        wind_threshold = float(prefs.get('wind_threshold_kmh', 50.0))
        heat_threshold = float(prefs.get('heat_threshold_c', 35.0))
        uv_threshold = float(prefs.get('uv_threshold', 6.0))
        aqi_threshold = float(prefs.get('aqi_threshold', 60.0))

        rain_values = [point.precipitation or 0.0 for point in bundle.hourly if point.precipitation is not None]
        if rain_enabled and rain_values:
            peak = max(rain_values)
            if peak >= rain_threshold:
                add('heavy_rain', 'moderate' if peak < rain_threshold * 1.5 else 'severe',
                    'Heavy rainfall threshold reached',
                    f'Forecast precipitation peaks at {peak:.1f} mm in the next 24 hours (threshold {rain_threshold:.1f} mm).')

        winds = [point.wind_speed or 0.0 for point in bundle.hourly if point.wind_speed is not None]
        if wind_enabled and winds:
            peak_wind = max(winds)
            if peak_wind >= wind_threshold:
                add('strong_wind', 'moderate' if peak_wind < wind_threshold * 1.4 else 'severe',
                    'Strong wind threshold reached',
                    f'Forecast wind speed peaks at {peak_wind:.0f} km/h in the next 24 hours (threshold {wind_threshold:.0f} km/h).')

        highs = [day.temperature_max for day in bundle.daily if day.temperature_max is not None]
        if heat_enabled and highs:
            peak_heat = max(highs)
            if peak_heat >= heat_threshold:
                add('high_temperature', 'moderate' if peak_heat < heat_threshold + 4 else 'severe',
                    'High temperature threshold reached',
                    f'Forecast high reaches {peak_heat:.1f}°C within the outlook period (threshold {heat_threshold:.1f}°C).')

        uv_values = [point.uv_index for point in bundle.hourly if point.uv_index is not None]
        if uv_enabled and uv_values:
            peak_uv = max(uv_values)
            if peak_uv >= uv_threshold:
                add('high_uv', 'moderate' if peak_uv < 8 else 'severe',
                    'High UV index expected',
                    f'Forecast UV index reaches {peak_uv:.1f} (threshold {uv_threshold:.1f}).')

        if any((point.weather_code or -1) >= 95 for point in bundle.hourly):
            add('thunderstorm', 'severe', 'Thunderstorm possible',
                f'The forecast includes {condition_label(95).lower()} conditions. Confirm with official warnings before making safety decisions.')

        aqi = None
        if bundle.air_quality:
            aqi = bundle.air_quality.european_aqi if bundle.air_quality.european_aqi is not None else bundle.air_quality.us_aqi
        if air_enabled and aqi is not None and aqi >= aqi_threshold:
            add('poor_air', 'moderate' if aqi < 100 else 'severe', 'Poor air quality threshold reached',
                f'Modelled AQI is {aqi:.0f} (threshold {aqi_threshold:.0f}). This is model data, not a station measurement.')

        note = (
            'These alerts are threshold checks computed from live provider values. They are not official weather warnings. '
            'No official warning feed is connected. Consult your national meteorological service for severe-weather decisions.'
        )
        return AlertResponseOut(
            location=bundle.location,
            alerts=result,
            official_warnings_available=False,
            note=note,
            source=source,
        )


_service: AlertService | None = None


def get_alert_service() -> AlertService:
    global _service
    if _service is None:
        _service = AlertService()
    return _service
