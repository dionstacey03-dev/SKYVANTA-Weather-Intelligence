from __future__ import annotations

import time
import re
from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.v1 import account, ai, auth, weather
from app.core.config import public_env, settings
from app.core.errors import (
    ServiceError,
    http_exception_handler,
    service_error_handler,
    unhandled_error_handler,
    validation_error_handler,
)
from app.core.logging import configure_logging, get_logger
from app.core.security import new_id
from app.db.session import create_tables
from app.providers.registry import close_weather_provider

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    configure_logging()
    # Vercel may start multiple serverless instances concurrently. Schema creation
    # belongs to the Alembic release step, never to production worker startup.
    if not settings.is_production:
        create_tables()
    logger.info('skyvanta_started', **public_env())
    yield
    await close_weather_provider()
    logger.info('skyvanta_stopped')


app = FastAPI(
    title='SKYVANTA Weather Intelligence API',
    version='1.0.0',
    description='Grounded weather intelligence powered by Open-Meteo. Never fabricates weather data or official warnings.',
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allow_headers=['Content-Type', 'X-CSRF-Token', 'X-Request-ID'],
)

app.add_exception_handler(ServiceError, service_error_handler)
app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_error_handler)
app.add_exception_handler(Exception, unhandled_error_handler)


@app.middleware('http')
async def request_context(request: Request, call_next):
    supplied_id = request.headers.get('x-request-id', '')
    request_id = supplied_id if re.fullmatch(r'[A-Za-z0-9._-]{1,64}', supplied_id) else new_id()
    structlog.contextvars.bind_contextvars(request_id=request_id)
    started = time.perf_counter()
    try:
        response = await call_next(request)
    finally:
        duration_ms = round((time.perf_counter() - started) * 1000, 2)
        logger.info(
            'http_request',
            method=request.method,
            path=request.url.path,
            status=getattr(response, 'status_code', 500) if 'response' in locals() else 500,
            duration_ms=duration_ms,
        )
        structlog.contextvars.clear_contextvars()
    response.headers['X-Request-ID'] = request_id
    response.headers.setdefault('X-Content-Type-Options', 'nosniff')
    response.headers.setdefault('X-Frame-Options', 'DENY')
    response.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.headers.setdefault('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)')
    if settings.is_production:
        response.headers.setdefault('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
        # Public weather and geocoding responses are safe to cache at Vercel's
        # edge. This gives cross-instance caching even when Redis is not set up.
        public_get_paths = (
            '/api/v1/weather/current',
            '/api/v1/weather/hourly',
            '/api/v1/weather/daily',
            '/api/v1/air-quality',
            '/api/v1/geocoding/search',
            '/api/v1/geocoding/reverse',
            '/api/v1/alerts',
            '/api/v1/historical',
            '/api/v1/insights',
            '/api/v1/map/points',
            '/api/v1/map/radar',
        )
        if request.method == 'GET' and response.status_code < 400 and request.url.path in public_get_paths:
            response.headers.setdefault('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300')
    return response


app.include_router(auth.router, prefix='/api/v1')
app.include_router(auth.account_router, prefix='/api/v1')
app.include_router(account.router, prefix='/api/v1')
app.include_router(weather.router, prefix='/api/v1')
app.include_router(ai.router, prefix='/api/v1')


@app.get('/api/v1/health', tags=['System'])
async def health() -> dict:
    return {
        'status': 'ok',
        'service': 'SKYVANTA Weather Intelligence API',
        'version': '1.0.0',
        'config': public_env(),
    }
