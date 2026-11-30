from __future__ import annotations

import asyncio
import json
import time
from typing import Any, Protocol

from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)


class CacheBackend(Protocol):
    async def get(self, key: str) -> Any | None: ...
    async def set(self, key: str, value: Any, ttl: int) -> None: ...
    async def delete(self, key: str) -> None: ...


class MemoryCache:
    """Process-local TTL cache used when Redis is not configured."""

    def __init__(self) -> None:
        self._data: dict[str, tuple[float, str]] = {}
        self._lock = asyncio.Lock()

    async def get(self, key: str) -> Any | None:
        async with self._lock:
            entry = self._data.get(key)
            if not entry:
                return None
            expires, payload = entry
            if expires < time.time():
                self._data.pop(key, None)
                return None
            return json.loads(payload)

    async def set(self, key: str, value: Any, ttl: int) -> None:
        async with self._lock:
            self._data[key] = (time.time() + ttl, json.dumps(value, default=str))

    async def delete(self, key: str) -> None:
        async with self._lock:
            self._data.pop(key, None)


class RedisCache:
    """Redis-compatible cache. Falls back gracefully to memory if unavailable."""

    def __init__(self, url: str) -> None:
        import redis.asyncio as redis

        self._client = redis.from_url(url, decode_responses=True, socket_connect_timeout=2, socket_timeout=2)
        self._fallback = MemoryCache()

    async def get(self, key: str) -> Any | None:
        try:
            raw = await self._client.get(key)
            return json.loads(raw) if raw else None
        except Exception as exc:
            logger.debug('redis_cache_get_failed', error=str(exc))
            return await self._fallback.get(key)

    async def set(self, key: str, value: Any, ttl: int) -> None:
        try:
            await self._client.set(key, json.dumps(value, default=str), ex=ttl)
        except Exception as exc:
            logger.debug('redis_cache_set_failed', error=str(exc))
            await self._fallback.set(key, value, ttl)

    async def delete(self, key: str) -> None:
        try:
            await self._client.delete(key)
        except Exception:
            await self._fallback.delete(key)


_cache: CacheBackend | None = None


def get_cache() -> CacheBackend:
    global _cache
    if _cache is None:
        _cache = RedisCache(settings.redis_url) if settings.redis_url else MemoryCache()
    return _cache


def reset_cache() -> None:
    global _cache
    _cache = None
