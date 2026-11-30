from __future__ import annotations

from typing import Any

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.logging import get_logger

logger = get_logger(__name__)


class ServiceError(Exception):
    def __init__(self, message: str, status_code: int = 503, code: str = 'service_error') -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code


async def service_error_handler(_: Request, exc: ServiceError) -> JSONResponse:
    logger.warning('service_error', code=exc.code, status=exc.status_code, message=exc.message)
    return JSONResponse(status_code=exc.status_code, content={'detail': exc.message, 'code': exc.code})


async def http_exception_handler(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    detail = exc.detail if isinstance(exc.detail, str) else 'Request could not be completed'
    return JSONResponse(status_code=exc.status_code, content={'detail': detail})


async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    errors = exc.errors()
    messages = [f"{'.'.join(str(p) for p in error.get('loc', [])[1:])}: {error.get('msg', 'invalid')}" for error in errors[:5]]
    return JSONResponse(status_code=422, content={'detail': 'Invalid request', 'errors': messages})


async def unhandled_error_handler(_: Request, exc: Exception) -> JSONResponse:
    logger.exception('unhandled_error', error_type=type(exc).__name__)
    return JSONResponse(status_code=500, content={'detail': 'An internal error occurred. Please try again later.'})


def error_payload(message: str, code: str = 'error', **extra: Any) -> dict[str, Any]:
    return {'detail': message, 'code': code, **extra}
