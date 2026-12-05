from __future__ import annotations

from app.core.config import settings


def test_password_reset_reports_missing_production_email_delivery_without_account_disclosure(client, monkeypatch):
    created = client.post('/api/v1/auth/register', json={
        'email': 'reset-check@example.com',
        'password': 'StrongPass123!',
        'full_name': 'Reset Check',
    })
    assert created.status_code == 200

    monkeypatch.setattr(settings, 'environment', 'production')
    known = client.post('/api/v1/auth/password-reset/request', json={'email': 'reset-check@example.com'})
    unknown = client.post('/api/v1/auth/password-reset/request', json={'email': 'unknown@example.com'})

    assert known.status_code == 200
    assert unknown.status_code == 200
    assert known.json()['message'] == unknown.json()['message']
    assert 'delivery is not configured' in known.json()['message'].lower()
    assert 'token' not in known.json()['message'].lower()
