"""Optional live smoke check against the configured weather provider.

Run from the backend directory:
    .venv\\Scripts\\python.exe scripts\\live_smoke.py

This makes real network requests and prints only provider-derived values.
"""
from __future__ import annotations

import asyncio
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.providers.open_meteo import OpenMeteoProvider  # noqa: E402


async def main() -> None:
    provider = OpenMeteoProvider()
    try:
        snapshot = await provider.get_snapshot(6.9271, 79.8612, hours=24, days=7)
        print('provider:', provider.name)
        print('updated_at:', snapshot.updated_at.isoformat())
        print('current_time:', snapshot.current.time.isoformat())
        print('temperature_c:', snapshot.current.temperature)
        print('weather_code:', snapshot.current.weather_code)
        print('hourly_points:', len(snapshot.hourly))
        print('daily_points:', len(snapshot.daily))
        print('air_quality_available:', snapshot.air_quality is not None)
        print('checked_at:', datetime.now(timezone.utc).isoformat())
    except Exception as exc:
        print(f'LIVE CHECK FAILED: {type(exc).__name__}: {exc}')
        raise SystemExit(1)
    finally:
        await provider.aclose()


if __name__ == '__main__':
    asyncio.run(main())
