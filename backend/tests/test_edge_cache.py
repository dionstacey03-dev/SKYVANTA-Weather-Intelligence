from __future__ import annotations

from app.core.config import settings


def test_public_weather_get_uses_vercel_edge_cache(client, monkeypatch):
    monkeypatch.setattr(settings, 'environment', 'production')

    response = client.get(
        '/api/v1/weather/current',
        params={'latitude': 6.9271, 'longitude': 79.8612},
    )

    assert response.status_code == 200
    assert response.headers['cache-control'] == 'public, s-maxage=60, stale-while-revalidate=300'


def test_authenticated_session_endpoint_is_not_edge_cached(client, monkeypatch):
    monkeypatch.setattr(settings, 'environment', 'production')

    response = client.get('/api/v1/auth/me')

    assert response.status_code == 200
    assert 'cache-control' not in response.headers
