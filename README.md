# Life OS — Goal Tracker

A production-ready personal goal tracking app with hierarchical goals, automatic score calculation, and health data integration.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router) + React 18 + TypeScript |
| Styling | Tailwind CSS v4 + Radix UI primitives |
| State | TanStack Query (server) + Zustand (UI) |
| Charts | Recharts |
| Backend | Next.js API Routes |
| Database | PostgreSQL + Prisma ORM |
| Auth | NextAuth.js v5 (credentials) |
| Health | WHOOP OAuth v1 + Apple Health upload |

## Quick Start (Local)

### 1. Prerequisites

- Node.js 20+
- Docker (for PostgreSQL) or a local PostgreSQL instance

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env with your values
```

### 4. Start PostgreSQL

```bash
docker compose up postgres -d
```

### 5. Run migrations + seed

```bash
npm run db:push        # push schema (dev)
npm run db:seed        # seed example goals
```

Or with migrations (recommended for production):

```bash
npx prisma migrate dev --name init
npm run db:seed
```

### 6. Start the app

```bash
npm run dev
# Open http://localhost:3000
```

## Docker Compose (Full Stack)

```bash
cp .env.example .env
# Fill in ENCRYPTION_KEY and NEXTAUTH_SECRET:
# openssl rand -base64 32

docker compose up -d
# Open http://localhost:3000
```

## Environment Variables

| Variable | Description | Required |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | ✅ |
| `ENCRYPTION_KEY` | AES-256 key for token encryption | ✅ |
| `NEXTAUTH_SECRET` | NextAuth session secret | ✅ |
| `NEXTAUTH_URL` | App base URL | ✅ |
| `APP_USERNAME` | Login username | ✅ |
| `APP_PASSWORD` | Login password | ✅ |
| `WHOOP_CLIENT_ID` | WHOOP Developer App client ID | Optional |
| `WHOOP_CLIENT_SECRET` | WHOOP Developer App client secret | Optional |
| `WHOOP_REDIRECT_URI` | OAuth callback URL | Optional |

## Score Calculation

Scores are computed bottom-up (0–100):

1. **Metric score**: `clamp((currentValue / targetValue) × 100, 0, 100)`
2. **Leaf goal score**: weighted average of its metrics
3. **Parent goal score**: `childrenScore × (1 - influence) + ownMetricScore × influence`
4. **Category score**: weighted average of top-level goals
5. **Life score**: weighted average of categories

**Color coding**: 🔴 0–40 · 🟡 41–70 · 🟢 71–100

## WHOOP Integration

1. Register an app at [developer.whoop.com](https://developer.whoop.com)
2. Set the redirect URI to `{APP_URL}/api/integrations/whoop/callback`
3. Add `WHOOP_CLIENT_ID` and `WHOOP_CLIENT_SECRET` to `.env`
4. Connect in Settings → Integrations

Metrics synced: Recovery Score, HRV, Resting HR, Sleep Performance, Sleep Duration, Strain

## Apple Health Integration

Since Apple Health has no cloud API, two approaches are supported:

**Option 1 — iOS Shortcuts upload** (implemented):
- POST to `/api/integrations/apple/upload`
- Body: `{ metrics: [{ key, value, unit?, recordedAt }] }`
- Map metric keys to `externalMetricKey` in your HEALTH_SYNC metrics

**Option 2 — Native companion app** (webhook):
- Build an iOS app using HealthKit
- Push data to the same `/api/integrations/apple/upload` endpoint

Supported Apple Health keys: `steps`, `active_energy`, `heart_rate`, `hrv`, `sleep_duration`, `weight`

## API Reference

```
GET    /api/goals                         All goals (nested tree)
POST   /api/goals                         Create goal
GET    /api/goals/:id                     Get goal
PUT    /api/goals/:id                     Update goal
DELETE /api/goals/:id                     Archive goal
GET    /api/goals/:id/score               Score + breakdown
GET    /api/goals/:id/history             Score history

POST   /api/metrics                       Create metric
PUT    /api/metrics/:id                   Update metric
DELETE /api/metrics/:id                   Delete metric
GET    /api/metrics/:id/entries           Metric entries
POST   /api/metrics/:id/entries           Add entry

GET    /api/dashboard                     All dashboard data
GET    /api/scores                        Life + category scores

POST   /api/integrations/whoop/auth       Start OAuth
GET    /api/integrations/whoop/callback   OAuth callback
POST   /api/integrations/whoop/sync       Manual sync

POST   /api/integrations/apple/upload     Upload health data

GET    /api/settings                      Get settings
PUT    /api/settings                      Update settings
```

## Development Scripts

```bash
npm run dev           # Start dev server
npm run build         # Production build
npm run db:migrate    # Run migrations
npm run db:push       # Push schema (no migration file)
npm run db:seed       # Seed example data
npm run db:studio     # Prisma Studio GUI
npm run db:reset      # Reset + reseed
```
