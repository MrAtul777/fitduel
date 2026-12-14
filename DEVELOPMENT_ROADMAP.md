# FitDuel — 6-Phase Development Roadmap & Verification Milestones

> **Execution Discipline:** Each phase is built end-to-end (Database -> Backend API -> Frontend UI -> Validation -> Automated Tests -> Documentation Update) and verified with a stakeholder check-in before advancing to the next phase.

---

## Third-Party Integration Verification Matrix (Rule 8 & 9 Compliance)

Before designing Phase 4 adapters, official provider documentation was audited:

| Provider | Official API Status | Auth Mechanism | Webhook / Sync Capability | Documented Constraints & Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **Strava** | Live (`developers.strava.com`, v3 REST) | OAuth 2.0 (`activity:read_all`) | Push Webhooks (`create`, `update`, `delete`, `deauthorize`) | New apps have athlete capacity limits until Strava review approval; GPS privacy zones must be stripped; Strava data must never train ML models. |
| **Lyfta** | Live (`my.lyfta.app/api/v1/workouts` + Sandbox `/api/sandbox/v1/workouts`) | Bearer Personal API Key (`my.lyfta.app/community/api`) or OAuth (`training:read`) | Polling + Manual "Sync Now" (`60 req/min`, `5,000/day`) | No public push webhook endpoint; adapter supports user API key connection, live sandbox testing, and scheduled/manual sync into Deduplication Engine. |
| **Hevy** | Live (`developers.hevy.com`, `api.hevyapp.com/v1/workouts`) | Personal API Key (`api-key` header, requires Hevy Pro) + OAuth App | Workout Events delta endpoint (`/v1/workouts/events`) | OAuth apps allow up to **10 accounts** before Hevy team review. Adapter supports both OAuth flow and Hevy Pro API Key fallback + Screenshot/CSV universal fallback for free-tier users. |

---

## Milestone Breakdown Across Phases 1–6

### Phase 1: Product Foundation (Current Phase — Complete)
- **M1.1**: Pre-coding requirements analysis, missing product decision defaults, and mathematical XP fairness audit (`ARCHITECTURE.md`).
- **M1.2**: 34-model normalized PostgreSQL schema & ER diagram (`DATABASE_SCHEMA.md` + `apps/api/prisma/schema.prisma`), validated with `prisma validate`.
- **M1.3**: Versioned `/api/v1` REST API contract specification (`API_DOCUMENTATION.md`) & Express modular API shell (`/api/v1/health`, `/api/docs`).
- **M1.4**: Shared TypeScript domain package (`@fitduel/shared`) with Zod contracts & data-driven `DEFAULT_SCORING_RULES_V1` + unit tests.
- **M1.5**: Next.js mobile-first design system (`@fitduel/web`) with Tailwind sport-energetic tokens, state-complete UI primitives, responsive 5-tab mobile / desktop sidebar shell, and PWA manifest.
- **Gate 1 Check-In**: Confirm missing product decisions (D1–D8) before starting Phase 2.

---

### Phase 2: Core MVP
- **M2.1 — Auth & 5-Step Onboarding**: Registration, Login, Google OAuth, Email Verification, Password Reset, Refresh Token Rotation, Logout All Devices, and 5-Step Onboarding Wizard.
- **M2.2 — Versioned XP Engine & Ledger**: Independently unit-tested XP calculator covering all 11 categories, piecewise/step cardio scaling, Gym set/PB qualification, daily category anti-splitting aggregation, daily XP cap (`100 XP`), weekly consistency bonuses (`+10/+20/+35`), and immutable `XPTransaction` ledger.
- **M2.3 — Activity Tracking & Recalculation**: Manual workout logger (cardio, gym exercise/set builder, duration/rounds), activity history, detail view, edit/delete with atomic XP recalculation.
- **M2.4 — Four-Leaderboard Engine**: Consistency (default + 52-week GitHub grid), Personal Improvement (rolling 30d vs baseline + anti-sandbagging floor), Overall Achievement (daily/weekly/monthly/all-time), and 10 Activity-Specific leaderboards (`Asia/Kolkata` default + per-user timezone).
- **M2.5 — Squads, Invites & Dashboard + Public Landing Page**: Squad creation, WhatsApp/native invite links (`/squads/join/[token]`), squad accountability feed, complete 5-question Mobile-First Dashboard, and 13-section Public Conversion Website with live product preview.
- **Gate 2 Check-In**: Full E2E MVP walkthrough + unit & integration test suite green.

---

### Phase 3: Social, Gamification & Viral Sharing
- **M3.1 — Accountability Interactions**: Reactions (`LIKE`, `FIRE`, `STRONG`, `CLAP`, `CONSISTENT`), comments, and Weekly Squad Summary digests.
- **M3.2 — Flexible Challenge Engine**: All 8 challenge types, private friend challenge builder, enrollment, progress tracking, and challenge leaderboards.
- **M3.3 — Gamification & Personal Analytics**: Lifetime XP levels, 4-category Achievement unlocking engine, Recharts personal analytics dashboard, and private body measurement trends.
- **M3.4 — Client-Side Viral Share Studio**: HTML Canvas generator for `1080×1080` Transparent Stat Sticker, `1080×1920` Story Card, and `1080×1920` Weekly Squad Podiums with location/weight privacy toggles, PNG download, and Web Share API.
- **M3.5 — Event-Driven Notifications**: In-app notification inbox, customizable preferences, and optional email notification templates.
- **Gate 3 Check-In**: Social, challenge, and share card verification.

---

### Phase 4: Automated Integrations, OCR & Deduplication
- **M4.1 — Provider Adapter Framework & Deduplication Engine**: Cross-provider similarity matcher (`±15m` overlap, provider ID constraint, user merge review queue).
- **M4.2 — Strava OAuth 2.0 & Signed Webhooks**: Connect, historical import, real-time webhook create/update/delete, GPS privacy sanitization, disconnect & data purge.
- **M4.3 — Lyfta & Hevy Adapters**: Official REST v1 workout/exercise/set importers (`my.lyfta.app` & `api.hevyapp.com`) with sandbox & API-key/OAuth modes.
- **M4.4 — Universal Screenshot OCR & CSV Importer**: Vision/Tesseract extraction -> mandatory user edit/confirm screen -> verification tagging; CSV column mapper with duplicate preview & error reporting.
- **Gate 4 Check-In**: Multi-source ingestion & zero-duplicate XP verification.

---

### Phase 5: Admin Console, Anti-Cheat & Internal Product Analytics
- **M5.1 — RBAC Admin Console & Executive Analytics**: Acquisition, Activation, Engagement, D1/D7/D30/W4 Retention, and North Star Metric (*Weekly Active Users Completing Personal Target*).
- **M5.2 — User, Squad & Suspicious Activity Moderation**: Anti-cheat risk queue (`0–100` risk score), appeal workflow, screenshot audit, account suspend/restore, and immutable `AuditLog`.
- **M5.3 — Versioned Scoring Configurator & Platform Controls**: Live Admin UI to publish new `ScoringRuleVersion` rules, feature flags, announcements, and maintenance mode.
- **Gate 5 Check-In**: Admin security, RBAC, and rule-version snapshot isolation tests.

---

### Phase 6: Hardening, Load Testing & Production Deployment
- **M6.1 — Comprehensive QA & E2E Automation**: Playwright full 10-step user journey E2E suite, Vitest coverage across timezone boundaries & concurrency, k6/autocannon leaderboard & ingestion load benchmarks.
- **M6.2 — Security & Privacy Compliance Audit**: OWASP checklist, CSRF/XSS/SQLi verification, GDPR export/delete verification, third-party API compliance audit.
- **M6.3 — CI/CD & Production Deployment Readiness**: GitHub Actions pipeline (lint, typecheck, test, migration check), Docker/Railway/Cloud Run API config, Vercel Web config, backup runbooks, and Final Implementation Report.
