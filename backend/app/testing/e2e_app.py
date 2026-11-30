"""Deterministic FastAPI application for browser end-to-end tests.

This module is intentionally separate from ``app.main``: it installs a fixed
weather provider and an isolated SQLite database before the application is
imported. It is never used in production or by the live API smoke checks.
"""
from __future__ import annotations

import os
import tempfile
from pathlib import Path

_TEST_DIR = Path(tempfile.mkdtemp(prefix='skyvanta-e2e-'))
os.environ.setdefault('DATABASE_URL', f'sqlite:///{_TEST_DIR / "e2e.db"}')
os.environ.setdefault('SECRET_KEY', 'e2e-secret-key-with-at-least-32-characters')
os.environ.setdefault('ENVIRONMENT', 'development')
os.environ.setdefault('RATE_LIMIT_PER_MINUTE', '10000')
os.environ.setdefault('AI_PROVIDER', 'grounded')
os.environ.setdefault('CACHE_TTL_SECONDS', '600')

from app.main import app  # noqa: E402
from app.providers.registry import set_weather_provider  # noqa: E402
from app.testing.fake_provider import FakeProvider  # noqa: E402

set_weather_provider(FakeProvider())

__all__ = ['app']
