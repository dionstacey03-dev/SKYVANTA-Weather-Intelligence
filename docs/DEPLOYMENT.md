# SKYVANTA — Deployment Guide

This document describes the exact configuration and commands for deploying SKYVANTA to
**Vercel (frontend)** and any **Python host that can run Uvicorn** (Render, Fly.io,
Railway, Azure Container Apps, or a VM). No API keys are required for the core product:
Open-Meteo is public and the deterministic grounded AI responder works without credentials.

## 1. Architecture

```
Browser ──HTTPS──> Vercel (static Vite build + PWA service worker)
                        │  /api/* requests (same-origin via Vercel rewrite OR absolute URL)
                        ▼
                  Python API (FastAPI + Uvicorn)
                        ├── PostgreSQL (SQLAlchemy + Alembic)
                        ├── Vercel edge cache (public GET responses, production)
                        ├── Redis (optional shared TTL cache; in-process fallback)
                        └── Open-Meteo (weather, air quality, geocoding, history)
```

- The frontend is a static SPA. `frontend/vercel.json` rewrites all paths to
  `index.html` so React Router deep links work, and serves the manifest with the correct
  MIME type.
- The service worker **never intercepts `/api/`**. Offline weather fallback is handled in
  the app via `localStorage` and is explicitly labelled stale (see §6).
- Auth uses `HttpOnly` cookies (`skyvanta_session`, `skyvanta_csrf`) with `SameSite=Lax`
  locally and `SameSite=None; Secure` when `ENVIRONMENT=production`. Cross-site cookie
  delivery requires HTTPS on both origins.

## 2. Environment variables

### Backend (Python host)

Copy `.env.example` to the host's secret store and set:

| Variable | Required in production | Example / notes |
|---|---|---|
| `ENVIRONMENT` | yes | `production` (enforces secret + DB checks at startup) |
| `DEBUG` | yes | `false` |
| `LOG_LEVEL` | no | `INFO` |
| `SECRET_KEY` | **yes** | `python -c "import secrets; print(secrets.token_urlsafe(48))"` — min 32 chars |
| `DATABASE_URL` | **yes** | `postgresql+psycopg://USER:PASSWORD@HOST:5432/skyvanta` |
| `CORS_ORIGINS` | yes | `https://skyvanta-weather-intelligence.vercel.app` (comma-separated; no trailing slash) |
| `CORS_ORIGIN_REGEX` | no | Defaults to a strict hostname pattern for this project's Vercel preview deployments, so preview URLs can call the API without allowing arbitrary Vercel projects. |
| `REDIS_URL` | no | `redis://...`; leave empty for in-process TTL cache |
| `RAINVIEWER_API_KEY` | no | Legacy compatibility only; RainViewer's public radar feed does not require a key |
| `AI_PROVIDER` | no | `grounded` (default) \| `openai` \| `ollama` |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | if `openai` | `gpt-4o-mini` |
| `OLLAMA_BASE_URL` / `OLLAMA_MODEL` | if `ollama` | e.g. `http://ollama:11434`, `llama3.2` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | no | Email verification/reset; left blank → disabled |
| `ACCESS_TOKEN_MINUTES` | no | default `10080` (7 days) |
| `RESET_TOKEN_MINUTES` | no | default `30` |
| `CACHE_TTL_SECONDS` | no | default `600` |
| `PROVIDER_TIMEOUT_SECONDS` / `PROVIDER_RETRIES` | no | `12.0` / `2` |
| `RATE_LIMIT_PER_MINUTE` | no | default `60` |

Startup validation rejects `ENVIRONMENT=production` with the default secret, `DEBUG=true`,
or a SQLite `DATABASE_URL`.

### Frontend (Vercel project settings)

| Variable | Value | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | `https://YOUR-API-HOST/api/v1` | If omitted, the app uses same-origin `/api/v1` (use only with a Vercel proxy/rewrite). |

`VITE_*` variables are embedded at **build time**. After changing one, trigger a new deploy.

## 3. Backend deployment

### 3.1 Install and migrate

Run from the repository root on the Python host (Python 3.11+; verified on 3.14):

```bash
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\python.exe -m pip install -r requirements.txt
# Linux/macOS:
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/alembic upgrade head
```

Production startup does not create or mutate database tables. **`alembic upgrade head` is
the authoritative schema step** and must run in the deploy pipeline before the app starts.
Local development still creates tables automatically for convenience.

### 3.2 Start the API

```bash
cd backend
.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers
```

Example `Procfile` / start command for Render or Railway:

```
uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers
```

For Fly.io, set `PORT=8080` in `fly.toml` and use the same command.

### 3.3 Health check

```bash
curl https://YOUR-API-HOST/api/v1/health
```

Expected keys: `status: "ok"`, `service`, `version`, and a `config` object with
`database`, `redis_cache`, `edge_cache`, `ai_provider`, `rain_radar`, `rain_radar_requires_key`, `email_configured`. Values reveal
configuration categories only — never secrets.

## 4. Frontend deployment to Vercel

1. Import the repository; set **Root Directory** to `frontend`.
2. Framework preset: **Vite**. Build command: `npm run build`. Output: `dist`.
3. Add `VITE_API_BASE_URL` as described in §2.
4. Deploy. `vercel.json` in `frontend/` supplies the SPA rewrite and PWA headers.

Local equivalent of the production build:

```bash
cd frontend
npm ci
npm run build
npm run preview        # serves dist/ on http://127.0.0.1:4173
```

## 5. Local development (zero-config)

```bash
# backend
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

# frontend (separate terminal; proxies /api to :8000)
cd frontend
npm run dev            # http://localhost:5173
```

SQLite (`backend/skyvanta.db`) and the in-process TTL cache are used automatically when
`DATABASE_URL` / `REDIS_URL` are unset. No PostgreSQL, Redis, or API keys are needed.

## 6. PWA and offline behaviour

- Manifest: `frontend/public/manifest.webmanifest`; icons: `frontend/public/icons/`.
- Service worker: `frontend/public/sw.js` precaches the app shell only and **never caches
  or intercepts `/api/`** requests.
- The app caches the last successful weather response per query key in `localStorage`.
  On a network failure (including an offline reload), it returns that cached payload with
  `stale: true` propagated to the response, `source`, and `current.source` levels. The UI
  shows **"Cached data — live refresh failed"** and **"Cached / possibly outdated"**.
  No fabricated fallback values are ever generated.
- Missing provider fields remain `null` and render as an em dash (`—`) rather than `0`.
- RainViewer radar metadata is fetched from its public endpoint and does not require an API
  key. If the provider is unavailable or has no recent frames, the map clearly reports that
  radar is temporarily unavailable; sampled Open-Meteo values remain separate from radar.

## 7. Verification commands

All commands below were run locally with the results shown in the final report.

```bash
# Backend
cd backend
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe scripts/live_smoke.py      # real Open-Meteo (network required)
.\.venv\Scripts\python.exe scripts/api_smoke.py       # full API against live provider

# Frontend
cd frontend
npx tsc --noEmit --pretty false
npm test -- --reporter=dot
npm run build
npm run test:e2e                                       # build + Playwright Chromium suite
```

Playwright requires one-time browser install: `npx playwright install chromium`.
E2E tests run against a deterministic `FakeProvider` backend (`app.testing.e2e_app`), so
they never depend on external weather data. Live-provider correctness is covered by the
two separate smoke scripts above.

## 8. Security checklist for production

- `ENVIRONMENT=production`, `DEBUG=false`, strong `SECRET_KEY`, PostgreSQL `DATABASE_URL`.
- HTTPS everywhere; `CORS_ORIGINS` restricted to the exact Vercel domain.
- Cookies are `HttpOnly`, `Secure`, `SameSite=None` in production; CSRF double-submit token
  required on all mutating requests.
- Rate limiting is enabled on auth and AI endpoints. Redis provides shared enforcement across workers; without it, rate limiting falls back to process-local memory. Public weather GET endpoints also use Vercel edge caching in production. All inputs are validated with Pydantic.
- No secrets in the Vite bundle: only `VITE_*` variables are exposed, and those are public
  configuration by design.
