"""Optional full API smoke check using the live provider.

Run from the backend directory:
    .venv\\Scripts\\python.exe scripts\\api_smoke.py

Prints HTTP status codes and a small selection of provider-derived values.
"""
from __future__ import annotations

import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

COLOMBO = {'latitude': 6.9271, 'longitude': 79.8612}
KANDY = {'latitude': 7.2906, 'longitude': 80.6337}


def main() -> None:
    yesterday = date.today() - timedelta(days=1)
    start = yesterday - timedelta(days=2)
    travel_start = date.today() + timedelta(days=2)

    with TestClient(app) as client:
        checks = [
            ('health', client.get('/api/v1/health')),
            ('weather/current', client.get('/api/v1/weather/current', params=COLOMBO)),
            ('geocoding/search', client.get('/api/v1/geocoding/search', params={'query': 'Colombo'})),
            ('geocoding/reverse', client.get('/api/v1/geocoding/reverse', params=COLOMBO)),
            ('air-quality', client.get('/api/v1/air-quality', params=COLOMBO)),
            ('alerts', client.get('/api/v1/alerts', params=COLOMBO)),
            ('historical', client.get('/api/v1/historical', params={
                **COLOMBO, 'start_date': start.isoformat(), 'end_date': yesterday.isoformat(),
            })),
            ('insights', client.get('/api/v1/insights', params=COLOMBO)),
            ('map/points', client.get('/api/v1/map/points', params={
                'north': 7.2, 'south': 6.7, 'east': 80.1, 'west': 79.6, 'layer': 'temperature',
            })),
            ('weather/compare', client.post('/api/v1/weather/compare', json={'locations': [
                {'name': 'Colombo', **COLOMBO}, {'name': 'Kandy', **KANDY},
            ]})),
            ('travel', client.post('/api/v1/travel', json={
                'destination': KANDY, 'destination_name': 'Kandy',
                'start_date': travel_start.isoformat(),
                'end_date': (travel_start + timedelta(days=4)).isoformat(),
            })),
            ('map/radar', client.get('/api/v1/map/radar')),
            ('ai/chat', client.post('/api/v1/ai/chat', json={
                'message': 'Will it rain tomorrow?',
                'location': {'name': 'Colombo', **COLOMBO},
                'history': [],
            })),
            ('reports/weather.pdf', client.post('/api/v1/reports/weather.pdf', json={
                'location': {'name': 'Colombo', 'country': 'Sri Lanka', **COLOMBO},
                'days': 3,
                'include_air_quality': True,
            })),
        ]

        failures = 0
        for name, response in checks:
            status = response.status_code
            if status >= 400:
                failures += 1
                print(f'{name}: HTTP {status} {response.text[:200]}')
                continue
            if name == 'weather/current':
                body = response.json()
                detail = f"{body['location']['name']} {body['current']['temperature']}°C at {body['current']['time']}"
            elif name == 'ai/chat':
                detail = response.json()['provider']
            elif name == 'reports/weather.pdf':
                detail = f'{len(response.content)} PDF bytes'
            elif name == 'health':
                detail = response.json()['config']['database']
            else:
                body = response.json()
                detail = f'{len(body) if isinstance(body, list) else "object"}'
            print(f'{name}: HTTP {status} ({detail})')

        print(f'FAILURES: {failures}')
        if failures:
            raise SystemExit(1)


if __name__ == '__main__':
    main()
