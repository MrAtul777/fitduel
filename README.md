# FitDuel

**The Social Leaderboard Where Showing Up Beats Showing Off.**

FitDuel is a mobile-first, multi-activity social fitness and consistency platform where hybrid athletes, friend groups (`4–15` members), beginners, and fitness communities track workouts across **11 activity categories**, build sustainable weekly habits, measure **30-day personal improvement** against their own baseline, and compete fairly with friends regardless of preferred sport.

---

## Core Architecture

| Workspace Package | Stack | Responsibility |
| :--- | :--- | :--- |
| [`apps/web`](./apps/web) | Next.js (App Router), React, TypeScript, Tailwind CSS, TanStack Query, React Hook Form, Zod, Recharts, PWA | Public Marketing Website, Mobile-First User Application (`375–430px` primary + responsive desktop), and RBAC Admin Console |
| [`apps/api`](./apps/api) | Node.js, Express.js, TypeScript, Prisma ORM, PostgreSQL 16, Redis 7 / BullMQ, S3/MinIO, OpenAPI 3.1 | Versioned REST API (`/api/v1`), XP Scoring & Immutable Ledger Engine, 4 Leaderboard Engines, Integration Adapters, Anti-Cheat & Admin Services |
| [`packages/shared`](./packages/shared) | TypeScript, Zod | Shared domain enums, DTO contracts, validation schemas, and data-driven `DEFAULT_SCORING_RULES_V1` |

---

## Quick Start (Local Development)

### 1. Prerequisites
- **Node.js** `>= 20.x` (verified on `v24.13.1`)
- **pnpm** `>= 9.x`
- **Docker Desktop** (for local PostgreSQL 16, Redis 7, and MinIO S3 storage — or point `.env` at managed Postgres/Redis)

### 2. Configure Environment
```powershell
Copy-Item .env.example .env
```

### 3. Start Local Infrastructure (Optional via Docker)
```powershell
pnpm infra:up
```

### 4. Install Dependencies & Validate Schema
```powershell
pnpm install
pnpm db:validate
pnpm db:generate
```

### 5. Run Typechecks, Tests & Dev Servers
```powershell
pnpm typecheck
pnpm test
pnpm dev
```
- **Web / PWA / Admin**: `http://localhost:3000`
- **REST API Health**: `http://localhost:4000/api/v1/health`
- **OpenAPI / Swagger Docs**: `http://localhost:4000/api/docs`

---

## Living Project Documentation
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Product analysis, missing decisions, mathematical XP validation, Mermaid system flows, and 38-screen UI/UX inventory.
- [`DATABASE_SCHEMA.md`](./DATABASE_SCHEMA.md) — Mermaid ER diagram and 34-table normalized PostgreSQL specification.
- [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md) — Versioned `/api/v1` REST API contract catalog.
- [`DEVELOPMENT_ROADMAP.md`](./DEVELOPMENT_ROADMAP.md) — 6-phase milestone plan & third-party provider audit.
- [`PROJECT_STATUS.md`](./PROJECT_STATUS.md) — Live phase and module tracker.
- [`CHANGELOG.md`](./CHANGELOG.md) — Engineering changelog.
