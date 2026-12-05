from __future__ import annotations

import os
from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEFAULT_SECRET = 'replace-with-a-long-random-secret'


class Settings(BaseSettings):
    """Environment-driven configuration. Secrets never live in source control."""

    model_config = SettingsConfigDict(env_file='.env', env_file_encoding='utf-8', extra='ignore', case_sensitive=False)

    environment: Literal['development', 'staging', 'production'] = 'development'
    debug: bool = False
    log_level: str = 'INFO'
    secret_key: str = _DEFAULT_SECRET

    database_url: str = 'sqlite:///./skyvanta.db'
    cors_origins: str = 'http://localhost:5173,http://127.0.0.1:5173'
    # Restrict preview CORS to this frontend's Vercel deployment hostnames only.
    cors_origin_regex: str = r'https://skyvanta-weather-intelligence-[a-z0-9-]+-dionstacey03-9459\\.vercel\\.app'
    redis_url: str = ''
    trust_proxy_headers: bool = False
    rainviewer_api_key: str = ''

    ai_provider: Literal['grounded', 'openai', 'ollama'] = 'grounded'
    openai_api_key: str = ''
    openai_model: str = 'gpt-4o-mini'
    ollama_base_url: str = 'http://localhost:11434'
    ollama_model: str = 'llama3.2'

    smtp_host: str = ''
    smtp_port: int = 587
    smtp_user: str = ''
    smtp_password: str = ''
    email_from: str = 'no-reply@skyvanta.app'

    access_token_minutes: int = 60 * 24 * 7
    reset_token_minutes: int = 30
    cache_ttl_seconds: int = 600
    provider_timeout_seconds: float = 12.0
    provider_retries: int = 2
    rate_limit_per_minute: int = 60

    @field_validator('cors_origins', mode='before')
    @classmethod
    def parse_origins(cls, value: object) -> str:
        if isinstance(value, list):
            return ','.join(str(item) for item in value)
        return str(value)

    @model_validator(mode='after')
    def enforce_production_secrets(self) -> Settings:
        if self.environment == 'production':
            if self.secret_key == _DEFAULT_SECRET or len(self.secret_key) < 32:
                raise ValueError('SECRET_KEY must be a strong random value in production')
            if self.debug:
                raise ValueError('DEBUG must be false in production')
            if self.database_url.startswith('sqlite'):
                raise ValueError('PostgreSQL DATABASE_URL is required in production')
        return self

    @property
    def origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(',') if origin.strip()]

    @property
    def is_production(self) -> bool:
        return self.environment == 'production'

    @property
    def email_configured(self) -> bool:
        return bool(self.smtp_host and self.smtp_user and self.smtp_password)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()


def public_env() -> dict[str, object]:
    """Non-sensitive configuration safe to include in diagnostics."""
    return {
        'environment': settings.environment,
        'database': settings.database_url.split('://')[0],
        'redis_cache': bool(settings.redis_url),
        'edge_cache': True,
        'ai_provider': settings.ai_provider,
        # RainViewer's public weather-maps endpoint does not require an API key.
        'rain_radar': True,
        'rain_radar_requires_key': False,
        'email_configured': settings.email_configured,
    }
