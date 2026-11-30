from __future__ import annotations

import os
import tempfile
from datetime import datetime, timedelta, timezone

import pytest

_TMP = tempfile.mkdtemp(prefix='skyvanta-tests-')
os.environ['DATABASE_URL'] = f'sqlite:///{os.path.join(_TMP, 'test.db')}'
os.environ['SECRET_KEY'] = 'test-secret-key-with-at-least-32-characters'
os.environ['ENVIRONMENT'] = 'development'
os.environ['RATE_LIMIT_PER_MINUTE'] = '10000'
os.environ['AI_PROVIDER'] = 'grounded'
os.environ['CACHE_TTL_SECONDS'] = '600'

from fastapi.testclient import TestClient  # noqa: E402

from app.core.cache import reset_cache  # noqa: E402
from app.main import app  # noqa: E402
from app.providers.registry import set_weather_provider  # noqa: E402
import app.services.ai_service as ai_service_module  # noqa: E402
import app.services.alert_service as alert_service_module  # noqa: E402
import app.services.insight_service as insight_service_module  # noqa: E402
import app.services.report_service as report_service_module  # noqa: E402
import app.services.weather_service as weather_service_module  # noqa: E402


from app.testing.fake_provider import FakeProvider  # noqa: E402

@pytest.fixture(autouse=True)
def reset_services():
    reset_cache()
    for module in [weather_service_module, alert_service_module, insight_service_module, ai_service_module, report_service_module]:
        module._service = None
    provider = FakeProvider()
    set_weather_provider(provider)
    yield provider
    set_weather_provider(None)


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client