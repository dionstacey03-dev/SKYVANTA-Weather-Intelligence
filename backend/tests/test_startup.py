from __future__ import annotations

import asyncio
from types import SimpleNamespace

import app.main as main


def test_production_startup_does_not_run_schema_creation(monkeypatch):
    """Production schema changes must be applied by Alembic, not serverless startup."""
    monkeypatch.setattr(main, "settings", SimpleNamespace(is_production=True))
    monkeypatch.setattr(main, "configure_logging", lambda: None)
    monkeypatch.setattr(main, "public_env", lambda: {})
    monkeypatch.setattr(
        main,
        "create_tables",
        lambda: (_ for _ in ()).throw(AssertionError("DDL must not run at production startup")),
    )

    async def close_provider():
        return None

    monkeypatch.setattr(main, "close_weather_provider", close_provider)

    async def run_lifespan():
        async with main.lifespan(None):
            pass

    asyncio.run(run_lifespan())
