from __future__ import annotations

import hashlib
import hmac
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
import jwt

from app.core.config import settings

SESSION_COOKIE = 'skyvanta_session'
CSRF_COOKIE = 'skyvanta_csrf'


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(rounds=12)).decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))
    except (ValueError, TypeError):
        return False


def new_id() -> str:
    return str(uuid.uuid4())


def new_token() -> str:
    return secrets.token_urlsafe(32)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode('utf-8')).hexdigest()


def create_token(subject: str, purpose: str = 'access', expires_minutes: int | None = None) -> str:
    now = datetime.now(timezone.utc)
    minutes = expires_minutes or settings.access_token_minutes
    payload: dict[str, Any] = {
        'sub': subject,
        'purpose': purpose,
        'iat': int(now.timestamp()),
        'exp': int((now + timedelta(minutes=minutes)).timestamp()),
        'jti': new_id(),
    }
    return jwt.encode(payload, settings.secret_key, algorithm='HS256')


def decode_token(token: str, purpose: str = 'access') -> dict[str, Any] | None:
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=['HS256'])
    except jwt.PyJWTError:
        return None
    if payload.get('purpose') != purpose:
        return None
    return payload


def csrf_cookie_value(token: str) -> str:
    """CSRF token is derived from the session JWT so it cannot be set cross-site."""
    return hmac.new(settings.secret_key.encode('utf-8'), token.encode('utf-8'), hashlib.sha256).hexdigest()


def csrf_is_valid(session_token: str | None, supplied: str | None) -> bool:
    if not session_token or not supplied:
        return False
    return hmac.compare_digest(csrf_cookie_value(session_token), supplied)


def cookie_settings() -> dict[str, Any]:
    return {
        'httponly': True,
        'secure': settings.is_production,
        'samesite': 'none' if settings.is_production else 'lax',
        'path': '/',
    }
