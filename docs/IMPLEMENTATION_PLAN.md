# SKYVANTA — Implementation Plan

## Workspace assessment
- Workspace inspected: **empty** (no existing files, no git repository).
- Toolchain: Node v24.21.0 / npm 11.19.0, Python 3.14.7 / pip 26.2.1, Git 2.55.
- No existing dependencies or configuration to preserve.
- No Redis / PostgreSQL server installed locally; both are supported via environment
  configuration, with a zero-config SQLite + in-memory-cache development path so the
  product runs immediately without external infrastructure.

## Architecture decisions
1. **Monorepo**: `frontend/` (Vite + React 18 + TS strict), `backend/` (FastAPI), `docs/`, `scripts/`.
2. **Data honesty**: Open-Meteo is the primary provider. All values are real API responses.
   No fabricated weather, no invented warnings, no self-produced meteorological forecasts.
   Derived indices (activity scores, alert thresholds) are explicitly labelled as
   SKYVANTA interpretations of provider data, never as official warnings.
3. **Provider abstraction**: `WeatherProvider` protocol + registry. Open-Meteo implements
   current/hourly/daily/air-quality/geocoding/historical. Additional providers can be
   registered without touching API routes.
4. **Caching & resilience**: TTL cache (in-memory default, Redis-compatible optional),
   bounded exponential-backoff retries, timeouts, response validation via Pydantic,
   upstream error mapping, stale-cache fallback with explicit `stale` metadata.
5. **Units**: conversion occurs in one shared module on each side; canonical storage is
   metric (C, km/h, hPa, mm, km) and conversion is exact and tested.
6. **Auth**: bcrypt password hashing, JWT in HttpOnly/Secure/SameSite cookies, CSRF double
   submit token for mutating requests, rate limiting on auth/AI endpoints, strict
   authorization checks on user-owned resources.
7. **Database**: SQLAlchemy 2 models + Alembic migrations. PostgreSQL via `DATABASE_URL`;
   SQLite fallback for local development. Indexes + foreign keys on all user data.
8. **AI**: provider abstraction with OpenAI + Ollama implementations and a deterministic
   *grounded* responder used when no credentials are configured. Every answer is built
   from backend-fetched weather context; prompt instructs no invented values or warnings.
9. **Maps**: Leaflet + OpenStreetMap raster tiles with real Open-Meteo point data overlays.
   Optional RainViewer key enables genuine radar tiles; if absent the UI says so rather
   than showing fake radar.
10. **UI**: shadcn-style accessible Radix primitives + CVA, Tailwind design tokens,
    Framer Motion transitions, lazy routes, TanStack Query caching, PWA service worker.

## Phases
| Phase | Scope | Status |
|---|---|---|
| 1 | Inspect workspace, scaffold monorepo, design system, config | Complete |
| 2 | Frontend shell, navigation, all 13+ pages, dashboard components | Complete |
| 3 | FastAPI backend + Open-Meteo provider + core weather endpoints | Complete |
| 4 | Charts, maps, location search | Complete |
| 5 | Database, auth, saved locations, preferences | Complete |
| 6 | AI assistant, alerts, notification centre | Complete |
| 7 | Sri Lanka intelligence, comparison, historical, travel, PDF reports | Complete |
| 8 | PWA, security review, tests, deployment docs | Complete |

See `docs/DEPLOYMENT.md` for production configuration and commands.

## Verification policy
Every phase ends with real commands (typecheck, build, pytest, lint) and only observed
passing results are reported as passing. Missing credentials or infrastructure are
documented explicitly; integrations are implemented and left ready for configuration.
