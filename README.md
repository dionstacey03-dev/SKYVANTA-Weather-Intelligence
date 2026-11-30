# SKYVANTA Weather Intelligence

**See Beyond the Sky.**

SKYVANTA is a full-stack weather intelligence platform built with React, TypeScript, FastAPI, and Open-Meteo. It combines live weather conditions, forecasts, air-quality data, interactive maps, historical trends, travel planning, location comparison, weather reports, and a weather-context-aware assistant.

> Weather values and forecasts come from the configured provider. SKYVANTA-generated insights are derived interpretations, not official meteorological warnings. Cached responses are explicitly marked as stale.

## Features

- Current, hourly, and daily weather
- Air quality and weather-derived alerts
- Search, saved locations, favourites, and preferences
- Interactive weather maps and location comparison
- Historical weather and travel weather planning
- PDF weather reports
- Grounded assistant with configurable grounded, OpenAI, or Ollama provider
- Cookie-based authentication with CSRF protection
- PWA app shell and clearly labelled offline weather cache
- FastAPI API, SQLAlchemy persistence, Alembic migrations, and automated tests

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Styling and UI | Tailwind CSS, Radix UI, Framer Motion |
| Data and charts | TanStack Query, Recharts |
| Maps | Leaflet, React Leaflet, OpenStreetMap |
| Backend | Python, FastAPI, Pydantic |
| Database | SQLAlchemy, SQLite (local), PostgreSQL (production), Alembic |
| Cache / rate limit | In-memory fallback, optional Redis |
| Testing | Pytest, Vitest, Testing Library, Playwright |

## Repository layout

```text
.
├── backend/
│   ├── app/
│   │   ├── api/          # API routes and dependencies
│   │   ├── core/         # configuration, security, cache, logging
│   │   ├── db/           # database session and base
│   │   ├── models/       # SQLAlchemy models
│   │   ├── providers/    # weather-provider adapters
│   │   ├── schemas/      # validated API schemas
│   │   └── services/     # application logic
│   ├── alembic/          # database migrations
│   ├── scripts/           # live/API smoke checks
│   └── tests/
├── frontend/
│   ├── public/            # PWA assets and service worker
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   ├── tests/             # unit and component tests
│   └── e2e/               # Playwright tests
├── docs/
│   ├── DEPLOYMENT.md
│   ├── IMPLEMENTATION_PLAN.md
│   └── SECURITY.md
└── scripts/
```

## Run locally

### Requirements

- Node.js 20+ (Node 24 is supported by the project configuration)
- Python 3.11+
- Git

No PostgreSQL, Redis, or API key is required for local development. SQLite and an in-process cache are used by default.

### 1. Configure the backend

Windows PowerShell:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item ..\.env.example .env
```

Linux/macOS:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp ../.env.example .env
```

For local development, the default configuration is suitable. Set `SECRET_KEY` to a random value for your own environment. Apply database migrations:

```bash
alembic upgrade head
```

Start the API:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API health check: `http://127.0.0.1:8000/api/v1/health`

### 2. Configure the frontend

In a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to the local FastAPI server.

## Quality checks

Backend (from `backend/` with its virtual environment active):

```bash
pytest -q
python scripts/api_smoke.py
python scripts/live_smoke.py
```

The live smoke tests require network access to the weather provider.

Frontend (from `frontend/`):

```bash
npm run typecheck
npm test
npm run lint
npm run build
npm run test:e2e
```

Playwright requires a browser install once:

```bash
npx playwright install chromium
```

## Environment configuration

See `.env.example` for all backend and frontend variables.

Important production settings:

- `ENVIRONMENT=production`
- `DEBUG=false`
- A strong `SECRET_KEY` (at least 32 characters)
- PostgreSQL `DATABASE_URL`
- Exact frontend origins in `CORS_ORIGINS`
- HTTPS for frontend and API
- Redis recommended for shared cache and rate limits across multiple workers
- `TRUST_PROXY_HEADERS=true` only when a trusted reverse proxy strips and replaces forwarded headers
- `VITE_API_BASE_URL` set at frontend build time to the deployed API `/api/v1` URL

## Security and deployment

Read [docs/SECURITY.md](docs/SECURITY.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) before production deployment.

## Screenshots

Add genuine screenshots of the running application in `docs/screenshots/` and embed them here when available. Do not use mockups as evidence of implemented functionality.

## Project status

The repository contains a broad implementation and automated test suites. Verify the full test suite and live-provider behaviour in your own environment before describing the current build as production-verified.
