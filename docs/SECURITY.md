# SKYVANTA Security Notes

## Implemented safeguards

- Passwords are hashed with bcrypt.
- Session tokens are signed JWTs stored in HttpOnly cookies.
- Mutating authenticated requests require a CSRF token.
- Browser request Origin validation uses the configured `CORS_ORIGINS` allowlist.
- CORS credentials are enabled only for configured origins.
- Password-reset tokens are purpose-bound, expiry-limited, and stored as hashes.
- Production configuration rejects the development secret, debug mode, and SQLite.
- Request IDs are validated before being reused.
- API responses include common security headers.
- Rate limiting uses Redis atomically when `REDIS_URL` is configured, with an in-process fallback.

## Production checklist

- [ ] Set `ENVIRONMENT=production` and `DEBUG=false`.
- [ ] Generate a unique strong `SECRET_KEY`; never reuse the example value.
- [ ] Use PostgreSQL and run `alembic upgrade head` before starting the service.
- [ ] Set `CORS_ORIGINS` to the exact HTTPS frontend origin(s), without wildcards.
- [ ] Set `VITE_API_BASE_URL` to the HTTPS API URL and rebuild the frontend.
- [ ] Configure Redis for shared rate limiting and cache in multi-worker deployments.
- [ ] Configure SMTP before enabling password reset; verify reset emails and generic responses.
- [ ] Confirm production cookies use `Secure` and `SameSite=None` for cross-site frontend/API deployments.
- [ ] Configure trusted proxy headers only behind a trusted proxy that overwrites them.
- [ ] Confirm HTTPS, backups, database migrations, and monitoring.
- [ ] Review provider terms and any API keys before publishing.

## Known operational considerations

- When Redis is unavailable, the rate limiter falls back to per-process memory. This is resilient for development, but not a shared enforcement boundary across multiple workers.
- Cookie-based auth across different sites can be affected by browser third-party-cookie restrictions. Prefer same-site custom domains or a same-origin API proxy where feasible.
- The health endpoint reports configuration categories only; do not expose secrets in health responses or logs.
- Weather-derived alerts are not official warnings. Keep that distinction visible in UI and reports.
