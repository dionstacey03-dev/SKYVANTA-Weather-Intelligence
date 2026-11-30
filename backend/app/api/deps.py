from __future__ import annotations

from typing import Annotated
from urllib.parse import urlparse

from fastapi import Depends, Header, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.errors import ServiceError
from app.core.config import settings
from app.core.ratelimit import limiter
from app.core.security import CSRF_COOKIE, SESSION_COOKIE, csrf_is_valid, decode_token
from app.db.session import get_db
from app.models.user import User

DbSession = Annotated[Session, Depends(get_db)]
EMAIL_KEY = 'skyvanta_user_id'


def client_key(request: Request) -> str:
    # Forwarded client IPs are spoofable unless the reverse proxy is trusted
    # and configured to overwrite the header. Keep disabled by default.
    forwarded = request.headers.get('x-forwarded-for') if settings.trust_proxy_headers else None
    if forwarded:
        return forwarded.split(',')[0].strip()
    return request.client.host if request.client else 'unknown'


async def rate_limit(request: Request) -> None:
    key = f'{client_key(request)}:{request.url.path}'
    await limiter.check(key)


async def get_optional_user(request: Request, db: DbSession) -> User | None:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None
    payload = decode_token(token)
    if not payload:
        return None
    user = db.get(User, payload.get('sub'))
    if not user:
        return None
    request.state.user_id = user.id
    return user


async def get_required_user(request: Request, db: DbSession) -> User:
    user = await get_optional_user(request, db)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Sign in to continue.')
    return user


async def verify_origin(request: Request, origin: Annotated[str | None, Header()] = None) -> None:
    """Allow state-changing browser requests only from configured trusted origins.

    Frontend and API may be hosted on different domains (e.g. Vercel + a
    separate FastAPI host), so comparing Origin to the API hostname is wrong.
    Requests without Origin are permitted for non-browser clients; cookie-
    authenticated writes still require the CSRF token dependency.
    """
    if request.method in {'GET', 'HEAD', 'OPTIONS'} or not origin:
        return

    parsed = urlparse(origin)
    if parsed.scheme not in {'http', 'https'} or not parsed.hostname:
        raise HTTPException(status_code=403, detail='Invalid request origin.')

    normalized = f'{parsed.scheme.lower()}://{parsed.netloc.lower()}'
    allowed = {
        f'{urlparse(item).scheme.lower()}://{urlparse(item).netloc.lower()}'
        for item in settings.origins
        if urlparse(item).scheme in {'http', 'https'} and urlparse(item).hostname
    }
    # Same-origin local API requests are accepted only when their origin is
    # explicitly configured, just like production frontend origins.
    if normalized not in allowed:
        raise HTTPException(status_code=403, detail='Cross-origin request rejected.')


async def require_csrf(request: Request, x_csrf_token: Annotated[str | None, Header()] = None) -> None:
    """Require CSRF only when a session exists; anonymous public POSTs stay usable."""
    session = request.cookies.get(SESSION_COOKIE)
    if not session:
        return
    supplied = x_csrf_token or request.headers.get('x-csrf-token')
    if not csrf_is_valid(session, supplied):
        raise HTTPException(status_code=403, detail='Invalid CSRF token. Please refresh the page and try again.')


async def require_csrf_strict(request: Request, x_csrf_token: Annotated[str | None, Header()] = None) -> None:
    session = request.cookies.get(SESSION_COOKIE)
    supplied = x_csrf_token or request.headers.get('x-csrf-token')
    if not session or not csrf_is_valid(session, supplied):
        raise HTTPException(status_code=403, detail='Invalid CSRF token. Please refresh the page and try again.')


def preferences_from_user(user: User | None) -> dict:
    if not user:
        return {}
    prefs: dict = {}
    if user.preferences:
        for field in [
            'notifications_enabled', 'alert_email', 'temperature_unit', 'wind_unit',
            'pressure_unit', 'precipitation_unit', 'theme',
        ]:
            prefs[field] = getattr(user.preferences, field)
    if user.alert_preferences:
        for field in [
            'high_uv', 'heavy_rain', 'strong_wind', 'poor_air', 'high_temperature',
            'low_temperature', 'thunderstorm', 'rain_threshold_mm', 'wind_threshold_kmh',
            'heat_threshold_c', 'cold_threshold_c', 'uv_threshold', 'aqi_threshold',
        ]:
            prefs[field] = getattr(user.alert_preferences, field)
    return prefs


CurrentUser = Annotated[User, Depends(get_required_user)]
OptionalUser = Annotated[User | None, Depends(get_optional_user)]
