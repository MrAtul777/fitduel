# FitDuel

**The Social Leaderboard Where Showing Up Beats Showing Off.**

FitDuel is a mobile-first, multi-activity social fitness and consistency platform where hybrid athletes, friend groups (`4–15` members), beginners, and fitness communities track workouts across **11 activity categories**, build sustainable weekly habits, measure **30-day personal improvement** against their own baseline, and compete fairly with friends regardless of preferred sport.

---

## Separated Monorepo Architecture

| Workspace Package | Default Port | Stack | Responsibility |
| :--- | :--- | :--- | :--- |
| [`apps/web`](./apps/web) | `3000` (or `3001`) | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Recharts | Public Conversion Landing Page (logged-out `/`) and Authenticated Athlete PWA (`/`, `/leaderboards`, `/add-activity`, `/squad`, `/profile`, `/onboarding`) — **zero admin bundle exposure**. |
| [`apps/admin`](./apps/admin) | `3002` | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS | **Standalone RBAC Admin Portal** (`/login`, Executive KPIs, Anti-Cheat Queue, Users & RBAC, Squad Governance, Versioned Scoring Configurator, Immutable AuditLog & Platform Controls). |
| [`apps/api`](./apps/api) | `4000` | Node.js, Express, TypeScript, Prisma ORM, PostgreSQL 16, bcryptjs, JWT + `HttpOnly` Cookies | Versioned REST API (`/api/v1/*` & isolated `/api/v1/admin/*`), Server-Governed XP & Ledger Engine, Anti-Cheat Risk Engine, and Immutable Audit Trail. |
| [`packages/shared`](./packages/shared) | — | TypeScript, Zod | Shared domain enums, DTO contracts, validation schemas, and `DEFAULT_SCORING_RULES_V1` XP engine. |
| [`packages/ui`](./packages/ui) | — | React, Tailwind tokens, Lucide | Shared design-system primitives (`Button`, `Input`, `Select`, `Card`, `Badge`, `SegmentedTabs`, `ConsistencyRing`). |

---

## Quick Start (Local Development)

```bash
# 1. Configure environment
cp .env.example .env

# 2. Install workspace dependencies & generate Prisma client
pnpm install
pnpm db:validate
pnpm db:generate

# 3. (Optional) Start PostgreSQL, Redis & MinIO via Docker and seed DB
pnpm infra:up
pnpm db:migrate
pnpm db:seed

# 4. Build shared packages, run typechecks & tests, and start servers
pnpm typecheck
pnpm test
pnpm dev
```

### Live Local Endpoints & Bootstrap Accounts
- **Public Site & Athlete Web App (`@fitduel/web`)**: `http://localhost:3000` *(or `http://localhost:3001` if `3000` is in use)*
  - Athlete Login: `aarav@fitduel.app` / `fitduel-consistency` *(or 1-click Demo Sign-In)*
- **Isolated Staff Admin Portal (`@fitduel/admin`)**: `http://localhost:3002`
  - Super Admin Login: `admin@fitduel.app` / `FitDuelAdmin!2026`
- **Backend REST API (`@fitduel/api`)**:
  - Health: `http://localhost:4000/api/v1/health`
  - Readiness: `http://localhost:4000/api/v1/health/ready`
  - OpenAPI Spec: `http://localhost:4000/api/docs`

### Run Individual Surfaces
```bash
pnpm dev:api    # Port 4000
pnpm dev:web    # Port 3000
pnpm dev:admin  # Port 3002
pnpm build      # Production build across all 5 workspaces
```
