from __future__ import annotations

from app.core.logging import get_logger
from app.providers.base import WeatherProvider
from app.providers.open_meteo import OpenMeteoProvider

logger = get_logger(__name__)

_provider: WeatherProvider | None = None


def get_weather_provider() -> WeatherProvider:
    global _provider
    if _provider is None:
        _provider = OpenMeteoProvider()
        logger.info('weather_provider_selected', provider=_provider.name)
    return _provider


def set_weather_provider(provider: WeatherProvider | None) -> None:
    """Used in tests and when registering an alternative provider."""
    global _provider
    _provider = provider


async def close_weather_provider() -> None:
    global _provider
    if _provider is not None:
        await _provider.aclose()
    _provider = None
