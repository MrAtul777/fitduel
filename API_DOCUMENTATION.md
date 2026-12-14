# FitDuel — REST API Architecture & Contract Specification (`/api/v1`)

All backend endpoints are versioned under **`/api/v1`** (designed so both the Next.js Web/PWA frontend and future native iOS/Android apps share identical contracts) and served alongside live OpenAPI 3.1 / Swagger UI documentation at **`/api/docs`**.

---

## 1. Global API Conventions

### 1.1 Standard Response Envelope
```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "req_01JFD8X9K2",
    "timestamp": "2026-12-14T10:05:00.000Z",
    "pagination": {
      "cursor": "act_912",
      "nextCursor": "act_885",
      "limit": 20,
      "total": 142
    }
  }
}
```

### 1.2 Standard Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Gym workouts require at least 1 exercise when logging sets.",
    "details": [
      { "field": "exercises", "issue": "Must contain at least 1 item" }
    ]
  },
  "meta": {
    "requestId": "req_01JFD8X9K2",
    "timestamp": "2026-12-14T10:05:00.000Z"
  }
}
```

### 1.3 Security, Rate Limiting & Trust Rules
- **Client XP Distrust**: No activity endpoint accepts an `xp` field from the client. All XP values are calculated exclusively on the backend by the Versioned XP Scoring Engine.
- **Authentication**: `HttpOnly; Secure; SameSite=Lax` cookies (`fd_access`, `fd_refresh`) + `Authorization: Bearer <token>` header fallback for future mobile apps, protected by Double-Submit CSRF token (`X-CSRF-Token`) on cookie-authenticated mutations.
- **Rate Limits**:
  - Auth endpoints (`/auth/*`): `10 req / min / IP`
  - OCR / Upload endpoints (`/imports/*`): `15 req / 5 min / user`
  - General authenticated mutations: `60 req / min / user`
  - Read / Leaderboard endpoints: `180 req / min / user`

---

## 2. Modular Endpoint Catalog

### 2.1 System & Health
- `GET /api/v1/health` — Liveness & dependency readiness (`postgres`, `redis`, `storage`, `activeRuleVersion`).
- `GET /api/docs` — Interactive OpenAPI 3.1 / Swagger UI.

### 2.2 Authentication & Session Management (`/api/v1/auth`)
- `POST /api/v1/auth/register` — Email, username, password registration + verification email dispatch.
- `POST /api/v1/auth/login` — Credential login + device session creation.
- `GET /api/v1/auth/google` & `GET /api/v1/auth/google/callback` — Google OAuth 2.0 flow.
- `POST /api/v1/auth/verify-email` & `POST /api/v1/auth/resend-verification` — Email verification workflow.
- `POST /api/v1/auth/refresh` — Rotate refresh token with reuse-attack detection.
- `POST /api/v1/auth/logout` — Revoke current session.
- `POST /api/v1/auth/logout-all` — Revoke all active sessions across devices.
- `POST /api/v1/auth/forgot-password` & `POST /api/v1/auth/reset-password` — Time-limited hashed token password reset.

### 2.3 Users, 5-Step Onboarding, Profile & Personal Analytics (`/api/v1/users`)
- `GET /api/v1/users/me` — Current user, profile, active weekly target, preferences, active squads, XP/level summary.
- `PATCH /api/v1/users/me` — Update personal profile & preferences (enforces 7-day timezone change cooldown).
- `PUT /api/v1/users/me/onboarding` — Persist Steps 1–5 (`personal`, `fitness`, `weeklyGoal`, `social`, `integrations`) and mark onboarding complete.
- `PUT /api/v1/users/me/goal` — Schedule weekly active-day target (`2–6` or custom `1–7`, effective immediately during onboarding or next Monday `00:00`).
- `GET /api/v1/users/me/dashboard` — Single aggregated mobile-first payload answering the 5 core dashboard questions (active days, weekly target ring, Mon–Sun calendar, today/week/month/level XP, 30-day improvement %, top-3 squad preview, recent activities).
- `GET /api/v1/users/me/analytics` — Personal charts (weekly/monthly trend, activity mix, XP trajectory, 30-day baseline comparison, exercise strength progression).
- `GET /api/v1/users/me/measurements` & `POST /api/v1/users/me/measurements` — Private body measurement log (never returned on `/users/:username`).
- `POST /api/v1/users/me/export` — GDPR/privacy self-service JSON archive export.
- `DELETE /api/v1/users/me` — Soft-delete account, disconnect integrations, revoke sessions, schedule PII purge.
- `GET /api/v1/users/:username` — Privacy-filtered public/squad-member profile.

### 2.4 Unified Activity Management & Social Interactions (`/api/v1/activities`)
- `POST /api/v1/activities` — Log manual workout across all 11 categories -> runs deduplication, anti-cheat risk check, daily bucket XP calculation, weekly bonus check, achievement unlock, and squad feed event.
- `GET /api/v1/activities` — Cursor-paginated activity list with filters (`category`, `userId`, `squadId`, `from`, `to`, `verificationStatus`).
- `GET /api/v1/activities/:id` — Detailed workout view (metrics, exercises & sets, XP breakdown & rule version, verification badge, reactions, comments).
- `PATCH /api/v1/activities/:id` — Edit eligible workout -> triggers atomic `(userId, localDate)` XP recalculation & ledger delta transaction.
- `DELETE /api/v1/activities/:id` — Soft-delete workout -> reverses XP delta & refreshes leaderboards.
- `POST /api/v1/activities/:id/reactions` & `DELETE /api/v1/activities/:id/reactions` — Toggle squad reactions (`LIKE`, `FIRE`, `STRONG`, `CLAP`, `CONSISTENT`).
- `POST /api/v1/activities/:id/comments` & `DELETE /api/v1/activities/:id/comments/:commentId` — Accountability comments.
- `POST /api/v1/activities/:id/appeal` — Submit user explanation if an activity was flagged by anti-cheat heuristics.

### 2.5 Screenshot OCR, CSV Import & Media Uploads (`/api/v1/imports` & `/api/v1/uploads`)
- `POST /api/v1/uploads/presign` — Generate validated S3/MinIO presigned upload URL (`image/jpeg`, `image/png`, `image/webp`, `text/csv`, max `10 MB`).
- `POST /api/v1/imports/screenshot/extract` — Run Vision/OCR extraction on uploaded workout screenshot -> returns editable draft (`EXTRACTED_AWAITING_CONFIRMATION`), never saving or awarding XP until user confirms.
- `POST /api/v1/imports/screenshot/:importId/confirm` — User-edited confirmation -> creates `SCREENSHOT_CONFIRMED` activity & awards XP.
- `POST /api/v1/imports/csv/preview` — Parse CSV with column mapping, validate rows, detect duplicates, return preview summary.
- `POST /api/v1/imports/csv/:importId/confirm` — Commit confirmed non-duplicate rows.
- `GET /api/v1/imports/deduplications` & `POST /api/v1/imports/deduplications/:id/resolve` — Review uncertain cross-provider matches (`MERGE` vs `KEEP_SEPARATE`).

### 2.6 Four-Leaderboard Engine (`/api/v1/leaderboards`)
- `GET /api/v1/leaderboards/consistency` — **Default leaderboard** (`period=weekly|monthly`, `squadId`, includes Mon–Sun grid, 52-week GitHub consistency heatmap, target completion %).
- `GET /api/v1/leaderboards/improvement` — Rolling 30-day vs baseline % improvement (`squadId`, `category` optional, baseline calibration progress if `<6` workouts).
- `GET /api/v1/leaderboards/achievement` — Total XP rankings (`period=daily|weekly|monthly|all_time`, `squadId`, daily cap progress).
- `GET /api/v1/leaderboards/activity/:category` — Comparable category rankings (`RUNNING`, `WALKING`, `CYCLING`, `GYM`, `HOME_WORKOUT`, `YOGA`, `HIIT`, `SWIMMING`, `HIKING`, `SPORTS`).
- `GET /api/v1/leaderboards/history/me` — User's historical weekly podium & snapshot history.

### 2.7 Squads, WhatsApp Invites & Accountability Feed (`/api/v1/squads`)
- `POST /api/v1/squads` — Create squad (`name`, `description`, `privacy`, `avatarUrl`).
- `GET /api/v1/squads` — List user's squads + member counts & user's current rank.
- `GET /api/v1/squads/:id` — Squad hub details, roster, active challenges, weekly summary.
- `PATCH /api/v1/squads/:id` — Owner/Admin squad settings update.
- `POST /api/v1/squads/:id/invitations` — Generate expiring invite link + preformatted WhatsApp share payload.
- `GET /api/v1/squads/invitations/:token` — Public invite preview (squad name, avatar, member count, inviter).
- `POST /api/v1/squads/join/:token` — Accept squad invitation (enforces `maxMembers` capacity & expiration).
- `PATCH /api/v1/squads/:id/members/:userId` & `DELETE /api/v1/squads/:id/members/:userId` — Role promotion/demotion, member removal, or self-leave.
- `GET /api/v1/squads/:id/feed` — Focused fitness accountability feed (completions, PBs, target milestones, challenge wins).

### 2.8 Challenge Management Engine (`/api/v1/challenges`)
- `POST /api/v1/challenges` — Create private squad or custom challenge across the 8 challenge types.
- `GET /api/v1/challenges` & `GET /api/v1/challenges/:id` — List & inspect challenge rules, live standings, and completion status.
- `POST /api/v1/challenges/:id/join` & `POST /api/v1/challenges/:id/leave` — Enrollment endpoints.

### 2.9 External Fitness Integrations & Webhooks (`/api/v1/integrations`)
- `GET /api/v1/integrations` — Status of connected providers (`STRAVA`, `LYFTA`, `HEVY`) + last sync timestamp.
- `POST /api/v1/integrations/strava/connect` & `GET /api/v1/integrations/strava/callback` — Strava OAuth 2.0 flow.
- `GET /api/v1/webhooks/strava` & `POST /api/v1/webhooks/strava` — Strava webhook verification handshake & signed event ingestion (`create`, `update`, `delete`, `deauthorize`).
- `POST /api/v1/integrations/lyfta/connect` & `POST /api/v1/integrations/lyfta/sync` — Connect Lyfta via API token/OAuth (`https://my.lyfta.app/api/v1/workouts`) and import strength sessions.
- `POST /api/v1/integrations/hevy/connect` & `POST /api/v1/integrations/hevy/sync` — Connect Hevy (`https://api.hevyapp.com/v1/workouts`, Personal API Key or OAuth App) and import workouts.
- `POST /api/v1/integrations/:provider/disconnect` — Revoke token & optionally purge provider-sourced raw data.

### 2.10 Achievements, Share Payloads & Notifications
- `GET /api/v1/achievements` — Unlocked & locked badge catalog + lifetime XP level progression.
- `GET /api/v1/share/card-data` — Privacy-sanitized data payload for client-side `1080×1080` Sticker, `1080×1920` Story, and `1080×1920` Squad Podium Canvas generation.
- `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `POST /api/v1/notifications/read-all`, `PUT /api/v1/notifications/preferences`.

### 2.11 Secure Admin Console & Product Analytics (`/api/v1/admin/*`)
*Protected by `requireAuth` + `requireAdminRole(['SUPER_ADMIN', 'ADMIN', 'MODERATOR'])`; every mutation writes an `AuditLog`.*
- `GET /api/v1/admin/analytics/overview` — DAU/WAU/MAU, North Star Metric (*Weekly Active Users Completing Personal Target*), acquisition/activation funnels, D1/D7/D30/W4 retention cohorts, integration breakdown.
- `GET /api/v1/admin/users`, `GET /api/v1/admin/users/:id`, `POST /api/v1/admin/users/:id/suspend`, `POST /api/v1/admin/users/:id/restore`.
- `GET /api/v1/admin/activities/flagged`, `POST /api/v1/admin/activities/:id/review` (`APPROVE`, `ADJUST_XP`, `REJECT`).
- `GET /api/v1/admin/scoring/versions` & `POST /api/v1/admin/scoring/versions` — Publish new versioned scoring configuration without mutating past `LeaderboardSnapshot` records.
- `GET /api/v1/admin/squads`, `POST /api/v1/admin/squads/:id/suspend`, `GET /api/v1/admin/reports`, `PATCH /api/v1/admin/reports/:id`.
- `GET /api/v1/admin/config`, `PUT /api/v1/admin/config` (feature flags, announcements, maintenance mode), `GET /api/v1/admin/audit-logs`.
