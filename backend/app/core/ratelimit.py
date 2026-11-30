from __future__ import annotations

import asyncio
import hashlib
import time
from uuid import uuid4

from app.core.config import settings
from app.core.errors import ServiceError
from app.core.logging import get_logger

logger = get_logger(__name__)


class SlidingWindowLimiter:
    """Sliding-window limiter with Redis sharing and a local fallback.

    Redis uses one atomic Lua operation so multiple API workers share limits.
    If Redis is unavailable, requests continue under a process-local fallback;
    operators should monitor the warning and restore Redis for multi-instance
    production deployments.
    """

    _SCRIPT = """
    local key = KEYS[1]
    local now = tonumber(ARGV[1])
    local cutoff = tonumber(ARGV[2])
    local limit = tonumber(ARGV[3])
    local window_ms = tonumber(ARGV[4])
    local member = ARGV[5]
    redis.call('ZREMRANGEBYSCORE', key, '-inf', cutoff)
    local count = redis.call('ZCARD', key)
    if count >= limit then
      return 0
    end
    redis.call('ZADD', key, now, member)
    redis.call('PEXPIRE', key, window_ms)
    return 1
    """

    def __init__(self) -> None:
        self._hits: dict[str, list[float]] = {}
        self._lock = asyncio.Lock()
        self._redis = None
        self._redis_unavailable_logged = False

    async def _redis_check(self, key: str, limit: int, window: int) -> bool | None:
        if not settings.redis_url:
            return None
        try:
            if self._redis is None:
                import redis.asyncio as redis
                self._redis = redis.from_url(
                    settings.redis_url, decode_responses=True,
                    socket_connect_timeout=2, socket_timeout=2,
                )
            now_ms = int(time.time() * 1000)
            window_ms = window * 1000
            safe_key = hashlib.sha256(key.encode()).hexdigest()
            result = await self._redis.eval(
                self._SCRIPT, 1, f'skyvanta:rate:{safe_key}',
                now_ms, now_ms - window_ms, limit, window_ms, uuid4().hex,
            )
            return bool(result)
        except Exception as exc:
            if not self._redis_unavailable_logged:
                logger.warning('redis_rate_limit_unavailable_using_local_fallback', error=str(exc))
                self._redis_unavailable_logged = True
            return None

    async def check(self, key: str, limit: int | None = None, window: int = 60) -> None:
        limit = limit or settings.rate_limit_per_minute
        allowed = await self._redis_check(key, limit, window)
        if allowed is True:
            return
        if allowed is False:
            raise ServiceError('Too many requests. Please slow down and try again shortly.', 429, 'rate_limited')

        now = time.time()
        async with self._lock:
            hits = [hit for hit in self._hits.get(key, []) if hit > now - window]
            if len(hits) >= limit:
                self._hits[key] = hits
                raise ServiceError('Too many requests. Please slow down and try again shortly.', 429, 'rate_limited')
            hits.append(now)
            self._hits[key] = hits
            if len(self._hits) > 5000:
                self._hits = {k: v for k, v in self._hits.items() if v and v[-1] > now - window}


limiter = SlidingWindowLimiter()
