from __future__ import annotations

from datetime import date, timedelta

from app.core.security import csrf_cookie_value
import app.services.weather_service as weather_service_module

API = '/api/v1'


def _auth_headers(cookies: dict) -> dict:
    return {'X-CSRF-Token': csrf_cookie_value(cookies['skyvanta_session'])}


def register(client, email='weather@example.com', password='StrongPass123!'):
    response = client.post(f'{API}/auth/register', json={
        'email': email,
        'password': password,
        'full_name': 'Weather Tester',
    })
    assert response.status_code == 200, response.text
    return response


def test_health(client):
    response = client.get(f'{API}/health')
    assert response.status_code == 200
    body = response.json()
    assert body['status'] == 'ok'
    assert body['config']['ai_provider'] == 'grounded'


def test_current_weather_uses_provider_values(client, reset_services):
    response = client.get(f'{API}/weather/current', params={'latitude': 6.9271, 'longitude': 79.8612})
    assert response.status_code == 200, response.text
    body = response.json()
    assert body['location']['name'] == 'Colombo'
    assert body['current']['temperature'] == 28.5
    assert body['current']['condition'] == 'Slight rain'
    assert len(body['hourly']) == 24
    assert len(body['daily']) == 7
    assert body['source']['provider'] == 'Open-Meteo'
    assert body['stale'] is False
    assert reset_services.calls >= 1


def test_hourly_and_daily_endpoints(client):
    hourly = client.get(f'{API}/weather/hourly', params={'latitude': 6.9, 'longitude': 79.8, 'hours': 12})
    daily = client.get(f'{API}/weather/daily', params={'latitude': 6.9, 'longitude': 79.8, 'days': 5})
    assert hourly.status_code == 200 and daily.status_code == 200
    assert len(hourly.json()['hourly']) == 12
    assert len(daily.json()['daily']) == 5


def test_air_quality_and_unavailable_are_honest(client):
    response = client.get(f'{API}/air-quality', params={'latitude': 6.9, 'longitude': 79.8})
    assert response.status_code == 200
    assert response.json()['european_aqi'] == 52


def test_geocoding_endpoints(client):
    search = client.get(f'{API}/geocoding/search', params={'query': 'colombo'})
    reverse = client.get(f'{API}/geocoding/reverse', params={'latitude': 6.9, 'longitude': 79.8})
    assert search.status_code == 200 and reverse.status_code == 200
    assert search.json()[0]['name'] == 'Colombo'
    assert reverse.json()['name'] == 'Colombo'


def test_alerts_are_derived_not_official(client):
    response = client.get(f'{API}/alerts', params={'latitude': 6.9, 'longitude': 79.8})
    assert response.status_code == 200
    body = response.json()
    assert body['official_warnings_available'] is False
    assert all(item['source_type'] == 'derived' for item in body['alerts'])
    assert body['alerts']
    assert 'not official' in body['note']


def test_historical_rejects_future_dates(client):
    today = date.today()
    response = client.get(f'{API}/historical', params={
        'latitude': 6.9,
        'longitude': 79.8,
        'start_date': today.isoformat(),
        'end_date': (today + timedelta(days=1)).isoformat(),
    })
    assert response.status_code == 422


def test_historical_returns_provider_data(client):
    end = date.today() - timedelta(days=1)
    response = client.get(f'{API}/historical', params={
        'latitude': 6.9,
        'longitude': 79.8,
        'start_date': (end - timedelta(days=3)).isoformat(),
        'end_date': end.isoformat(),
    })
    assert response.status_code == 200, response.text
    assert len(response.json()['hourly']) == 24


def test_insights_explain_uncertainty(client):
    response = client.get(f'{API}/insights', params={'latitude': 6.9, 'longitude': 79.8})
    assert response.status_code == 200
    body = response.json()
    assert 'uncertainty' in body['uncertainty'].lower()
    assert body['activity_scores']


def test_compare_returns_each_location(client):
    response = client.post(f'{API}/weather/compare', json={'locations': [
        {'name': 'Colombo', 'country': 'Sri Lanka', 'latitude': 6.9271, 'longitude': 79.8612},
        {'name': 'Kandy', 'country': 'Sri Lanka', 'latitude': 7.2906, 'longitude': 80.6337},
    ]})
    assert response.status_code == 200, response.text
    body = response.json()
    assert len(body) == 2
    assert body[0]['current']['temperature'] == 28.5


def test_travel_omits_dates_outside_forecast(client):
    start = date.today() + timedelta(days=1)
    response = client.post(f'{API}/travel', json={
        'origin': {'name': 'Colombo', 'latitude': 6.9271, 'longitude': 79.8612},
        'destination': {'name': 'Kandy', 'latitude': 7.2906, 'longitude': 80.6337},
        'start_date': start.isoformat(),
        'end_date': (start + timedelta(days=20)).isoformat(),
    })
    assert response.status_code == 200, response.text
    body = response.json()
    assert body['within_forecast_range'] is False
    assert 'outside' in body['note'].lower()


def test_map_points_are_discrete_samples(client):
    response = client.get(f'{API}/map/points', params={
        'north': 10, 'south': 5, 'east': 82, 'west': 79, 'layer': 'temperature',
    })
    assert response.status_code == 200, response.text
    body = response.json()
    assert len(body['points']) == 64
    assert 'not radar imagery' in body['note']


def test_radar_uses_public_feed_without_api_key(client, monkeypatch):
    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {'radar': {'past': [{'path': '/v2/radar/202612051200'}]}}

    class FakeAsyncClient:
        def __init__(self, **kwargs):
            self.kwargs = kwargs

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return None

        async def get(self, url):
            assert url == 'https://api.rainviewer.com/public/weather-maps.json'
            return FakeResponse()

    monkeypatch.setattr(weather_service_module.httpx, 'AsyncClient', FakeAsyncClient)
    response = client.get(f'{API}/map/radar')
    assert response.status_code == 200
    body = response.json()
    assert body['available'] is True
    assert body['tile_url'].startswith('https://tilecache.rainviewer.com/v2/radar/202612051200/')
    assert 'RainViewer' in body['attribution']


def test_report_pdf(client):
    response = client.post(f'{API}/reports/weather.pdf', json={
        'location': {'name': 'Colombo', 'country': 'Sri Lanka', 'latitude': 6.9271, 'longitude': 79.8612},
        'days': 3,
        'include_air_quality': True,
    })
    assert response.status_code == 200, response.text
    assert response.headers['content-type'] == 'application/pdf'
    assert response.content.startswith(b'%PDF')


def test_ai_chat_is_grounded(client):
    response = client.post(f'{API}/ai/chat', json={
        'message': 'Will it rain tomorrow?',
        'location': {'name': 'Colombo', 'latitude': 6.9271, 'longitude': 79.8612},
        'history': [],
    })
    assert response.status_code == 200, response.text
    body = response.json()
    assert body['grounded'] is True
    assert 'tomorrow' in body['reply'].lower()
    assert 'not official' in body['disclaimer'].lower()


def test_auth_flow_and_protected_data(client):
    response = register(client)
    cookies = dict(response.cookies)
    headers = _auth_headers(cookies)

    me = client.get(f'{API}/auth/me')
    assert me.json()['authenticated'] is True

    saved = client.post(f'{API}/locations', headers=headers, json={
        'name': 'Colombo', 'country': 'Sri Lanka', 'latitude': 6.9271, 'longitude': 79.8612,
        'timezone': 'Asia/Colombo',
    })
    assert saved.status_code == 200, saved.text
    location_id = saved.json()['id']

    listed = client.get(f'{API}/locations')
    assert listed.status_code == 200 and len(listed.json()) == 1

    patched = client.patch(f'{API}/locations/{location_id}', headers=headers, json={'is_favorite': True})
    assert patched.status_code == 200 and patched.json()['is_favorite'] is True

    prefs = client.put(f'{API}/preferences', headers=headers, json={
        'temperature_unit': 'fahrenheit', 'alert_heavy_rain': False,
    })
    assert prefs.status_code == 200, prefs.text
    assert prefs.json()['temperature_unit'] == 'fahrenheit'
    assert prefs.json()['alert_heavy_rain'] is False

    history = client.get(f'{API}/history')
    assert history.status_code == 200 and len(history.json()) == 1

    logout = client.post(f'{API}/auth/logout', headers=headers)
    assert logout.status_code == 200
    assert client.get(f'{API}/auth/me').json()['authenticated'] is False


def test_csrf_required_for_authenticated_writes(client):
    response = register(client, email='csrf@example.com')
    assert 'skyvanta_session' in response.cookies
    saved = client.post(f'{API}/locations', json={
        'name': 'Colombo', 'latitude': 6.9271, 'longitude': 79.8612,
    })
    assert saved.status_code == 403


def test_password_reset_dev_flow(client):
    requested = client.post(f'{API}/auth/password-reset/request', json={'email': 'weather@example.com'})
    assert requested.status_code == 200
    token = requested.json()['message'].split(': ')[-1]
    confirmed = client.post(f'{API}/auth/password-reset/confirm', json={
        'token': token, 'password': 'NewStrongPass123!',
    })
    assert confirmed.status_code == 200, confirmed.text


def test_stale_cache_is_labeled(client, reset_services):
    first = client.get(f'{API}/weather/current', params={'latitude': 6.9271, 'longitude': 79.8612})
    assert first.status_code == 200 and first.json()['stale'] is False
    reset_services.fail = True
    second = client.get(f'{API}/weather/current', params={'latitude': 6.9271, 'longitude': 79.8612})
    assert second.status_code == 200, second.text
    body = second.json()
    assert body['stale'] is True
    assert body['source']['stale'] is True
    assert body['current']['source']['stale'] is True


def test_vercel_preview_frontend_origin_is_allowed_for_api(client):
    response = client.options(
        f'{API}/weather/current',
        headers={
            'Origin': 'https://skyvanta-weather-intelligence-jpd8kc2he-dionstacey03-9459.vercel.app',
            'Access-Control-Request-Method': 'GET',
            'Access-Control-Request-Headers': 'content-type',
        },
    )
    assert response.status_code == 200
    assert response.headers['access-control-allow-origin'] == 'https://skyvanta-weather-intelligence-jpd8kc2he-dionstacey03-9459.vercel.app'
    assert response.headers['access-control-allow-credentials'] == 'true'


def test_unrelated_vercel_preview_origin_is_not_allowed(client):
    response = client.options(
        f'{API}/weather/current',
        headers={
            'Origin': 'https://unrelated-project-preview-dionstacey03-9459.vercel.app',
            'Access-Control-Request-Method': 'GET',
        },
    )
    assert 'access-control-allow-origin' not in response.headers
