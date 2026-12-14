# Changelog

All notable architectural and engineering changes to **FitDuel** are documented in this file.

## [0.1.0] - 2026-12-14 — Phase 1: Product Foundation

### Added
- Initialized pnpm monorepo (`apps/web`, `apps/api`, `packages/shared`) with strict TypeScript configuration, `.env.example`, and `docker-compose.yml` (`PostgreSQL 16`, `Redis 7`, `MinIO S3`).
- Authored complete pre-coding specifications: `ARCHITECTURE.md` (including mathematical XP scoring audit & 38-screen UI/UX inventory), `DATABASE_SCHEMA.md` (Mermaid ER diagram + 34 normalized models), `API_DOCUMENTATION.md` (`/api/v1` REST contracts), and `DEVELOPMENT_ROADMAP.md`.
- Implemented `@fitduel/shared` containing canonical activity enums, Zod validation schemas, level curve configuration, and versioned `DEFAULT_SCORING_RULES_V1` encoding all Section 8 XP tables as pure configuration data.
- Implemented complete 34-model PostgreSQL schema in `apps/api/prisma/schema.prisma` with anti-duplication constraints, soft-delete columns, immutable `XPTransaction` idempotency keys, and modular Express `/api/v1` + OpenAPI `/api/docs` foundation.
- Implemented mobile-first design system tokens, state-complete reusable UI primitives (`Skeleton`, `Loading`, `Empty`, `Error`, `Success`, `Disabled`, `Responsive`), PWA manifest, and responsive shell in `apps/web`.
