from __future__ import annotations

import asyncio

import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.api.deps import verify_origin
from app.core.config import settings
from app.core.security import cookie_settings


def make_request(method: str = 'POST') -> Request:
    return Request({
        'type': 'http',
        'method': method,
        'path': '/api/v1/auth/login',
        'headers': [],
        'scheme': 'https',
        'server': ('api.example.com', 443),
        'client': ('127.0.0.1', 12345),
    })


def test_origin_accepts_configured_frontend_separate_from_api(monkeypatch):
    monkeypatch.setattr(settings, 'cors_origins', 'https://frontend.example')
    asyncio.run(verify_origin(make_request(), 'https://frontend.example'))
    # The API hostname is deliberately different from the trusted frontend.


def test_origin_rejects_unconfigured_frontend(monkeypatch):
    monkeypatch.setattr(settings, 'cors_origins', 'https://frontend.example')
    with pytest.raises(HTTPException) as error:
        asyncio.run(verify_origin(make_request(), 'https://attacker.example'))
    assert error.value.status_code == 403


def test_origin_rejects_malformed_origin(monkeypatch):
    monkeypatch.setattr(settings, 'cors_origins', 'https://frontend.example')
    with pytest.raises(HTTPException) as error:
        asyncio.run(verify_origin(make_request(), 'javascript:alert(1)'))
    assert error.value.status_code == 403


def test_origin_check_skips_safe_methods():
    asyncio.run(verify_origin(make_request('GET'), 'https://attacker.example'))


def test_production_cookie_settings_are_cross_site_compatible(monkeypatch):
    monkeypatch.setattr(settings, 'environment', 'production')
    configured = cookie_settings()
    assert configured['secure'] is True
    assert configured['samesite'] == 'none'
    assert configured['httponly'] is True
