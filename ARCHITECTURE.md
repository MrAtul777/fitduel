# FitDuel — System Architecture, Scoring Audit & UI/UX Blueprint

> **Core Positioning:** *"Strava is for performance. FitDuel is for consistency, community, and self-improvement."*
> **Tagline:** *"The Social Leaderboard Where Showing Up Beats Showing Off."*

---

## 1. Product Requirements Analysis & Missing Product Decisions

### 1.1 Strategic Product Summary
FitDuel unifies **11 physical activity categories** (Running, Walking, Cycling, Gym / Weight Training, Home Workout, Yoga / Mobility, HIIT, Swimming, Hiking, Sports, Other Activities) into a **Consistency-First Social Fitness Platform** spanning three modular application environments:
1. **Public Marketing Website** — High-converting SEO/OG landing pages with live interactive dashboard previews.
2. **Mobile-First User PWA** — Primary `375–430px` viewport (scaling up to desktop sidebar layout) featuring 5-step onboarding, multi-method activity logging (Manual, OAuth/API Sync, Screenshot OCR, CSV Import), 4 distinct leaderboards, private friend squads (`4–15` core size, community-ready), challenges, personal analytics, and client-side viral share cards (`1080×1080` transparent sticker & `1080×1920` Story/Podium cards).
3. **Secure Admin Console** — Role-based (`SUPER_ADMIN`, `ADMIN`, `MODERATOR`) dashboard for platform analytics, user moderation, anti-cheat risk review, OCR queue inspection, and **versioned XP scoring configuration**.

### 1.2 Missing Product Decisions Identified & Recommended Engineering Defaults

During pre-coding analysis, the following ambiguous edge cases were identified and resolved with configurable defaults (surfaced for stakeholder sign-off at the Phase 1 check-in):

| # | Missing Decision | Risk if Unspecified | Configured Engineering Default |
| :- | :--- | :--- | :--- |
| **D1** | **Brand Name** | Workspace directory is `fitduel`, while prompt uses generic platform copy. | Centralized `APP_NAME=FitDuel` in config/tokens so branding can be renamed in one place if desired. |
| **D2** | **Minimum "Active Day" Qualification** | Users could log a `0.1 km` walk (`0 XP`) or `2-min` stretch to inflate Consistency % and farm weekly bonuses. | A calendar day (in the user's locked timezone, default `Asia/Kolkata`) counts as an **Active Day** only when the user earns **`>= 10 qualifying XP`** on that day. Sub-threshold workouts save to personal history (`0 XP`) without advancing active-day counters. |
| **D3** | **Consistency Score Cap & Tie-Breaking** | If User A (`5/5 = 100%`) and User B (`4/4 = 100%`) tie, ranking by raw workouts (`5 > 4`) violates the principle *"Users should not be punished for choosing a reasonable weekly target."* Conversely, uncapped scores (`5/2 = 250%`) reward sandbagging low targets. | 1. Score formula: `min(activeDays / weeklyTarget, 1.0) * 100` (capped at `100%`).<br>2. **Target Edit Lock**: Changing weekly target applies on **next Monday 00:00 local time** (prevents Sunday-night target lowering).<br>3. **Tie-Breaker**: Consecutive weeks hitting target (streak) -> Shared Co-Rank (`#1`) displayed equally, ordered alphabetically or by target adherence stability. |
| **D4** | **Personal Improvement Formula & Anti-Sandbagging** | Deliberate Week 1–2 underperformance (`10 XP/wk`) could yield `+1000%` improvement in Week 3. | 1. **Unlock Gate**: `>= 14 days` since first workout AND `>= 6 qualifying workouts`.<br>2. **Formula**: Rolling 30-day normalized active-day/XP rate vs prior 30-day baseline with a **Bayesian baseline floor (`45 XP/week` equivalent)**.<br>3. **Caps**: Weekly delta capped at `+50%`; rolling 30-day improvement capped at `+150%`. |
| **D5** | **Daily XP Cap Exact Default & Weekly Bonus Treatment** | Section 7C specifies `75–100 XP` daily cap, while Running `20 km+` awards `100 XP`. Also unclear if Weekly Consistency Bonuses (`+10 / +20 / +35`) stack (`+65`) or represent milestone tiers (`max +35`), and whether they get clipped by the daily workout cap. | 1. Default `dailyXpCap = 100` (configurable `75–100+` in Admin).<br>2. Weekly Consistency Bonuses default to **Incremental Highest-Tier Deltas** (`+10` at 3 days, `+10` delta at 5 days = `20` total, `+15` delta at 7 days = `35` total; toggleable to `CUMULATIVE` in rule config) and post as separate `WEEKLY_CONSISTENCY_BONUS` ledger entries outside the daily workout cap. |
| **D6** | **Verification Trust Policy by Context** | Blocking manual workouts from earning XP alienates beginners without wearables; blindly trusting extreme manual inputs enables leaderboard cheating. | 4 verification tiers (`API_VERIFIED`, `SCREENSHOT_CONFIRMED`, `MANUAL_ATTESTED`, `FLAGGED_PENDING_REVIEW`). In friend squads, non-flagged workouts earn `100%` XP with transparent source badges; workouts scoring `riskScore >= 75` hold XP pending review. Public/sponsored challenges can enforce `verifiedOnly = true`. |
| **D7** | **Squad Cardinality & Multi-Squad Support** | Section 9 targets `4–15` friend squads, yet a newly created squad starts with 1 founder before invitees join, and users often belong to both a friend group and a gym/office club. | Squads activate immediately at `1` member (`recommendedMin = 4`, `defaultMax = 15`, expandable for communities). Users may join up to `5` squads with an active squad selector across Dashboard & Leaderboards. |
| **D8** | **"Other Activities" Scoring Rule** | Listed as Category #11 in Section 6 without an explicit table in Section 8. | Default rule in `ScoringRuleVersion v1`: minimum `30 minutes` duration -> `20 XP` (configurable in Admin). |

---

## 2. Mathematical Validation of XP Scoring & Unfair Scenario Audit

> **Compliance Note:** Per Section 8, **no specified scoring bracket was silently altered**. Every bracket from Section 8 is encoded verbatim in `DEFAULT_SCORING_RULES_V1`, alongside versioned configuration switches to mitigate structural fairness anomalies.

### 2.1 Quantitative Effort-to-XP Normalization Matrix

Using Compendium of Physical Activities MET averages, we evaluated XP yield per hour and XP per 100 MET-minutes across beginner and intermediate archetypes:

| Activity | Representative Effort | Typical Duration | Approx. MET-min | Spec Base XP | XP / Hour | XP / 100 MET-min | Assessment |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| **Walking** | `5.0 km` @ `5 km/h` (3.5 MET) | 60 min | 210 | **25 XP** | 25.0 | 11.9 | Fair beginner entry (`2.5 km` = 10 XP). |
| **Running (Beginner)** | `5.0 km` @ `8.5 km/h` (8.5 MET) | 35 min | 298 | **40 XP** | 68.6 | 13.4 | Well calibrated vs MET effort. |
| **Running (Endurance)** | `10.0 km` @ `10.5 km/h` (10 MET) | 57 min | 570 | **70 XP** | 73.7 | 12.3 | Diminishing return slope prevents runaway XP. |
| **Cycling** | `10.0 km` @ `20 km/h` (6.8 MET) | 30 min | 204 | **35 XP** | 70.0 | 17.2 | `10 km` commute is generous (`35 XP` in 30m); flattens nicely at `20 km` (`45 XP`). |
| **Gym / Weights** | `4 exercises, 10 working sets` (5 MET) | 50 min | 250 | **40 XP** (`+5 PB = 45`) | 48.0 | 16.0 | Notice: Min qualifying session (`3 ex, 6 sets`) = `20 base + 12 bonus = 32 XP`; max = `20 + 20 + 5 = 45 XP`. Balanced! |
| **Home Workout** | `3+ exercises/rounds` (5.5 MET) | 25 min | 138 | **25–30 XP** | 60–72 | 18.1 | Strong beginner accessibility. |
| **HIIT** | `20 min` session (8.0 MET) | 20 min | 160 | **30 XP** | 90.0 | 18.8 | Highest XP/minute; requires daily category cap! |
| **Yoga / Mobility** | `25–45 min` flow (3.0 MET) | 35 min | 105 | **20 XP** | 34.3 | 19.0 | Fair for recovery/mobility; flat for 90-min sessions. |
| **Sports** | Football / Badminton / Cricket (7.0 MET) | 60–90 min | 490 | **25 XP** | 16.7–25 | **5.1** | **Under-rewarded for 60–120m games** (see Anomaly A2). |
| **Swimming** | `1,000 m` laps (8.0 MET) | 30 min | 240 | **45 XP** | 90.0 | 18.8 | Needs continuous range definitions (`500–999m`, `1000–1499m`). |
| **Hiking** | `5.0 km` trail (6.0 MET) | 90 min | 540 | **30 XP** | 20.0 | 5.6 | Conservative if flat terrain; fair for casual hikes. |

### 2.2 Seven Unfair / Exploitable Scenarios Identified & Engineered Mitigations

1. **A1 — Step-Bracket "Point Cliffs" (`4.99 km` vs `5.00 km`)**
   - *Math*: Running `4.99 km` yields `25 XP`, while `5.00 km` yields `40 XP` (`+60%` XP for `10 meters`). Additionally, Swimming specifies point values (`500 m: 25`, `1 km: 45`, `1.5 km+: 60`) leaving `501–999 m` undefined unless treated as continuous intervals `[500, 999.99]`.
   - *Solution*: Encode continuous interval brackets (`[250, 500)`, `[500, 1000)`, `[1000, 1500)`, `[1500, ∞)`) AND support `distanceScalingMode: 'STEP_BRACKET' | 'PIECEWISE_LINEAR'` in `ScoringRuleVersion`. Piecewise linear interpolation hits **every exact anchor value** in Section 8 (`1km=15, 3km=25, 5km=40, 7.5km=55, 10km=70, 15km=85, 20km=100`) while smoothly awarding `39.9 XP` for `4.99 km`.
2. **A2 — Duration-Flat Sports & Extended Sessions**
   - *Math*: A 90-minute Football match earns `25 XP` (`5.1 XP / 100 MET-min`), less than a 20-minute Home Workout (`25–30 XP`).
   - *Recommendation*: Keep `25 XP` as the v1 baseline per spec, and include an Admin-toggleable `extendedDurationBonus` (`+10 XP` for `60+ min` Sports; `+5 XP` for `50+ min` Yoga) for community tuning.
3. **A3 — Non-Distance Session Splitting Exploit**
   - *Scenario*: Section 8 mandates aggregating *distance-based* sports by day, so splitting a `6 km` run into three `2 km` runs yields `6 km = 40 XP` (not `3 × 15 = 45 XP`). However, without **duration/session category aggregation**, a user could split a `60-min` HIIT workout into three `20-min` HIIT entries (`3 × 30 = 90 XP`) or split `12` gym sets into two `6-set` logs (`2 × 32 = 64 XP`, bypassing the `45 XP` session cap!).
   - *Engine Mitigation*: **Universal Daily Category Re-Aggregation**. Whenever any activity on `localDate` is created, edited, or deleted, the XP Engine recalculates the entire `(userId, localDate)` bucket:
     - Cardio/Distance sports sum valid daily distance per category.
     - Gym merges distinct exercises & valid working sets across the day, capped at `45 XP/day`.
     - Duration categories (HIIT, Yoga, Home Workout, Sports, Other) award at most **one qualifying category reward per category per day**.
4. **A4 — The 7-Day Weekly Bonus (`+35 XP`) vs Rest-Day Principle**
   - *Scenario*: Awarding `+35 XP` at 7 active days vs `+20 XP` at 5 days pressures Overall XP competitors to skip rest days.
   - *Mitigation*: (a) Keep **Consistency Leaderboard** as the default view where `4/4 = 100%` ties `6/6 = 100%`; (b) allow low-strain `25-min Yoga/Mobility` or `1.5 km Walk` to count as healthy active recovery; (c) display a non-shaming Recovery Banner after 6 consecutive high-intensity days; (d) provide an Admin rule toggle `capWeeklyBonusAtPersonalTarget`.
5. **A5 — Cross-Provider Duplicate Ingestion (Lyfta/Hevy -> Strava Sync)**
   - *Scenario*: Strength apps auto-push workouts to Strava as `WeightTraining`. Importing both awards double XP.
   - *Mitigation*: Centralized **Deduplication Engine** matching `(userId, startTime ± 15 min, duration overlap >= 60%, compatible category)`. High-confidence matches (`score >= 0.85`) auto-merge into one canonical `Activity` with two `ActivitySource` pointers; medium-confidence (`0.60–0.84`) queue a 1-tap user merge prompt.
6. **A6 — Micro-Weight Gym Personal Best (`+5 XP`) Farming**
   - *Scenario*: Logging `10 sets × 1 rep × 2.5 kg` and adding `0.5 kg` daily to farm `+5 XP` PB bonuses.
   - *Mitigation*: PB bonus (`+5 XP`, max once per day) only unlocks for an exercise after the user has logged **`>= 3` historical baseline sessions** of that exercise on prior days, evaluated via Epley Estimated 1RM (`weight * (1 + reps/30)` for `reps <= 12`).
7. **A7 — Timezone Manipulation**
   - *Scenario*: Switching profile timezone on Sunday night from `Asia/Kolkata` to `Pacific/Honolulu` to retroactively log a missed week's workout.
   - *Mitigation*: Stamp immutable `utcStartAt` + `timezoneAtCreation` + `localDate` on activity creation; enforce a **7-day cooldown** on manual timezone changes taking effect at the start of the next ISO week.

---

## 3. Complete Application Architecture

### 3.1 High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients["Client Applications (Next.js App Router + PWA)"]
        MKT["Public Marketing Site<br/>(SSR / SEO / Live Preview)"]
        APP["User Web & Mobile PWA<br/>(Dashboard, 4 Leaderboards, Squads, Share Canvas)"]
        ADM["Admin Console<br/>(RBAC Analytics, Moderation, Rule Versioning)"]
    end

    subgraph API["Modular Backend API (Node.js + Express + TypeScript)"]
        GW["Security & API Gateway<br/>(CORS, Helmet, CSRF, Rate Limit, JWT/Cookie Auth, RBAC)"]
        AUTH["Auth & Onboarding Service"]
        ACT["Activity & Deduplication Service"]
        XP["Versioned XP Scoring & Ledger Engine"]
        LB["4-Leaderboard & Baseline Engine"]
        SOC["Squads, Feed, Challenges & Gamification Service"]
        INT["Integration Adapters<br/>(Strava, Lyfta, Hevy, OCR, CSV)"]
        NOTIF["Event-Driven Notification Service"]
        ADMIN_SVC["Admin, Risk & Audit Service"]
    end

    subgraph Workers["Background Workers (BullMQ)"]
        Q_WH["Webhook & Provider Sync Worker"]
        Q_LB["Leaderboard Snapshot & Weekly Reset Worker"]
        Q_NOTIF["Email & Digest Notification Worker"]
    end

    subgraph Data["Persistence & Infrastructure"]
        PG[("PostgreSQL 16<br/>(Prisma ORM — 34 Normalized Models)")]
        REDIS[("Redis 7<br/>(Leaderboard Cache, Queues, Rate Limits)")]
        S3[("S3 / MinIO Object Storage<br/>(Avatars, Workout Photos, OCR Screenshots)")]
    end

    subgraph External["Third-Party Providers"]
        GOOGLE["Google OAuth 2.0"]
        STRAVA["Strava OAuth + Webhooks v3"]
        LYFTA["Lyfta REST API v1"]
        HEVY["Hevy REST API v1"]
        VISION["Vision / Tesseract OCR"]
    end

    MKT & APP & ADM -->|HTTPS REST /api/v1| GW
    GW --> AUTH & ACT & XP & LB & SOC & INT & NOTIF & ADMIN_SVC
    ACT --> XP --> LB
    ACT & XP & SOC --> NOTIF
    AUTH & ACT & XP & LB & SOC & INT & NOTIF & ADMIN_SVC --> PG
    GW & LB & Workers --> REDIS
    ACT & INT & SOC --> S3
    INT --> Q_WH
    Q_WH & Q_LB & Q_NOTIF --> PG
    AUTH --> GOOGLE
    INT --> STRAVA & LYFTA & HEVY & VISION
```

### 3.2 Authentication & Session Rotation Flow

```mermaid
sequenceDiagram
    actor U as User Browser / PWA
    participant W as Next.js App
    participant A as Express Auth API
    participant DB as PostgreSQL (User / Session)

    U->>W: Submit Register / Login / Google OAuth
    W->>A: POST /api/v1/auth/login (or /oauth/google)
    A->>DB: Verify Argon2/Bcrypt hash & account status
    A->>DB: Create Session record (hashed refresh token, UA, IP, device)
    A-->>W: Set HttpOnly Secure Access + Refresh Cookies & CSRF Token
    Note over W,A: Access token short-lived (15m); Refresh token rotated on /auth/refresh (30d)
    U->>W: Logout All Devices
    W->>A: POST /api/v1/auth/logout-all
    A->>DB: Revoke all Session rows for userId + write AuditLog
```

### 3.3 Unified Activity Ingestion, Deduplication & XP Recalculation Flow

```mermaid
flowchart LR
    subgraph Sources["Ingestion Channels"]
        M["Manual Entry"]
        W["Strava Webhook / Lyfta / Hevy Sync"]
        O["Screenshot OCR (User Confirmed)"]
        C["CSV Mapper (User Confirmed)"]
    end

    NORM["Canonical Activity Normalizer"]
    RISK["Anti-Cheat & Anomaly Scorer<br/>(Pace, Timestamp, Duplicate Hash)"]
    DEDUP["Cross-Provider Deduplicator<br/>(Provider ID + ±15m Overlap)"]
    TX["DB Transaction:<br/>Upsert Activity + Metrics + Sets"]
    DAY_AGG["Daily Bucket Re-Aggregator<br/>(userId + localDate + Active RuleVersion)"]
    LEDGER["Immutable XPTransaction Delta<br/>(Daily Cap + Weekly Bonus Delta)"]
    CACHE["Invalidate Squad Leaderboard Cache<br/>& Evaluate Achievements"]

    M & W & O & C --> NORM --> DEDUP --> RISK --> TX
    TX -->|Eligible / Verified| DAY_AGG --> LEDGER --> CACHE
    TX -->|Risk >= 75| HOLD["Hold XP (FLAGGED_PENDING_REVIEW)<br/>Queue Admin Review"]
```

### 3.4 Four-Leaderboard Calculation Flow

1. **Consistency Leaderboard (Default)**:
   - Window: ISO Week (`Monday 00:00:00` to `Sunday 23:59:59` in user's locked timezone, default `Asia/Kolkata`) or Calendar Month.
   - Active Day predicate: `SUM(qualifying_activity_xp on localDate) >= 10`.
   - Score: `ROUND(LEAST(activeDays::numeric / weeklyTargetDays, 1.0) * 100, 1)`.
   - Tie-break: Multi-week target-completion streak -> Co-rank fairness display.
2. **Personal Improvement Leaderboard**:
   - Compares Current Rolling 30-Day Window (`[D-29, D]`) vs Baseline 30-Day Window (`[D-59, D-30]`) for users meeting the `>= 14 days & >= 6 qualifying workouts` gate.
   - Normalized Score: `((currentNormalizedWeeklyXP - baselineFloorXP) / baselineFloorXP) * 100`, clamped to `[-50%, +150%]`.
   - Activity-filtered mode uses category-specific volume (e.g., Running weekly km, Gym weekly Epley tonnage/sets, Walking weekly km).
3. **Overall Achievement Leaderboard**:
   - Sums `XPTransaction.amount` across `DAILY` (today), `WEEKLY` (Mon–Sun), `MONTHLY` (1st–end), or `ALL_TIME`, strictly respecting the `dailyXpCap` (`75–100 XP`) enforced at ledger write time.
4. **Activity-Specific Leaderboards (10 Categories)**:
   - Comparable primary metrics only:
     - Running / Walking / Cycling / Swimming / Hiking -> **Total Verified Distance** (with category XP & active sessions shown alongside).
     - Gym -> **Qualifying Working Sets** (secondary display: Sessions & PBs).
     - Home Workout / Yoga / HIIT / Sports -> **Qualifying Active Minutes & Sessions**.
   - **Weekly Reset & Historical Snapshots**: Every Monday `00:05` per timezone cohort, BullMQ persists immutable `LeaderboardSnapshot` rows carrying the `scoringRuleVersionId` so future rule edits never rewrite past podiums.

---

## 4. Complete UI/UX Screen Inventory & Wireframe Architecture

### 4.1 Design System Foundations
- **Aesthetic**: Sport-energetic dark-first surface palette (`Obsidian #090D16`, `Slate Card #111827`) paired with crisp daylight mode (`#F8FAFC`), high-contrast electric lime/emerald consistency accents (`#10B981` / `#84CC16`), energetic coral XP highlights (`#F97316`), and violet improvement badges (`#8B5CF6`).
- **Typography**: Geometric display headings (`Plus Jakarta Sans` / `Inter`) + tabular numerals (`JetBrains Mono` / `font-variant-numeric: tabular-nums`) for all leaderboards, timers, distances, and XP counters.
- **Mandatory UI States on Every Screen**: `Skeleton` (initial fetch), `Loading` (mutations), `Empty` (guided CTA, zero dead ends), `Error` (retry + diagnostic code), `Success` (toast/micro-celebration), `Disabled` (explicit validation reason), and `Responsive` (`320px`, `375–430px` primary mobile, `768px` tablet, `1280px+` desktop).

### 4.2 Complete Screen Inventory (38 Functional Screens Across 3 Environments)

#### Environment 1: Public Marketing Website (`apps/web/src/app/(marketing)`)
1. **`/` — Conversion Landing Page**: All 13 required sections (Hero with live interactive product dashboard preview, Product Philosophy, 3-Step How It Works, 11 Supported Activities Grid, Interactive 4-Leaderboard Tabs Preview, Personal Improvement Explainer, Friend Squads & WhatsApp Invite Preview, Challenges Showcase, Story/Sticker Share Card Preview, Beginner-Friendly Promise, FAQ Accordion, Bottom CTA, SEO Footer).
2. **`/privacy` & `/terms`** — Data protection, GPS privacy, medical disclaimer, and Strava/provider compliance disclosures.

#### Environment 2: User Application (`apps/web/src/app/(app)`)
- **Auth & Onboarding (`(auth)`)**
  3. **`/register`** — Email/password + Google OAuth + terms consent.
  4. **`/login`** — Email/password + Google OAuth + session persistence.
  5. **`/verify-email`** — Token verification & resend cooldown.
  6. **`/forgot-password` & `/reset-password`** — Secure token reset flow.
  7. **`/onboarding`** — 5-Step Guided Wizard (`1. Personal Info` -> `2. Fitness Profile` -> `3. Weekly Active-Day Target (2–6 / Custom)` -> `4. Create/Join Squad or Invite` -> `5. Optional Integrations`).
- **Primary Mobile Bottom Nav (5 Tabs) / Desktop Left Sidebar**
  8. **`/dashboard` (Tab 1: Home)** — Welcome header + squad switcher + notification bell, Circular Consistency Ring (`4/5 Active Days`) + Mon–Sun check calendar, Weekly Summary strip, Today/Week/Month/Level XP card, 30-Day Personal Improvement delta badge, Top-3 Squad Consistency Podium preview, Recent Activities list with verification pills, Quick Action bar.
  9. **`/leaderboards` (Tab 2: Leaderboards)** — 4-Tab Engine (`Consistency` [Default], `Improvement`, `Overall XP`, `By Activity`), Timeframe pills (`Weekly`, `Monthly`, `Daily`/`All-Time`), Squad vs Personal History toggle, GitHub-style 52-week Consistency Heatmap, rank movement arrows (`▲2`), score breakdown drawer.
  10. **`/activities/new` (Tab 3: Add Activity)** — Unified 3-Mode Activity Logger:
      - *Mode A*: Dynamic Manual Form (adapts fields for Cardio distance/duration, Gym exercise/set/rep/weight builder with warmup toggle, or Duration/Rounds workouts + photo upload).
      - *Mode B*: Screenshot Upload & OCR Extraction Confirm/Edit screen.
      - *Mode C*: CSV Upload, Column Mapper, Duplicate Preview & Batch Confirm screen.
  11. **`/activities` & `/activities/[id]`** — Filterable activity history & rich Activity Detail Screen (metrics, exercise set breakdown, XP audit explanation, source & verification badge, squad reactions, comments, edit/delete with live XP recalculation preview, "Share Story/Sticker" trigger).
  12. **`/squads` & `/squads/[id]` (Tab 4: Squad)** — Squad switcher, Create Squad modal, WhatsApp/Native Share invite generator, `/squads/join/[token]` invite landing screen, Squad Accountability Feed (workouts, PBs, target completions, reactions, comments), Member Roster & Role management (`OWNER`, `ADMIN`, `MEMBER`).
  13. **`/challenges` & `/challenges/[id]`** — Browse/Create Private Squad Challenges (8 challenge archetypes), rules & date range, join CTA, live challenge leaderboard & progress bar.
  14. **`/share` (Viral Share Studio)** — Live HTML Canvas generator for: (A) `1080×1080` Transparent Stat Sticker, (B) `1080×1920` Instagram Story Card with custom photo & safe-zone overlay, (C) `1080×1920` Weekly Squad Podiums, with privacy toggles (hide location, hide body weight) + PNG download + Web Share API.
  15. **`/profile` & `/users/[username]` (Tab 5: Profile & Personal Analytics)** — Level & XP progress bar, Achievement Badge Showcase, Recharts Personal Analytics (Weekly/Monthly volume, Activity mix donut, XP trajectory, 30-day self-improvement trend, private body measurements tracker).
  16. **`/settings/*`** — Account & Privacy (private profile, hide location/measurements, export JSON data, logout all devices, delete account), Notification Preferences, Connected Integrations (`Strava`, `Lyfta`, `Hevy` connect/sync/disconnect + Deduplication Merge Review queue).
  17. **`/notifications`** — Event-driven notification inbox with mark-read & deep links.

#### Environment 3: Admin Dashboard (`apps/web/src/app/(admin)`)
18. **`/admin`** — Executive KPI Overview (Total/DAU/WAU/MAU, North Star Metric: *Weekly Active Users Completing Personal Target*, retention cohorts, XP awarded, integration health).
19. **`/admin/users` & `/admin/users/[id]`** — Search, inspect profile & ledger, suspend/restore, process deletion/report tickets.
20. **`/admin/activities`** — Suspicious activity queue (`riskScore` breakdown), duplicate & screenshot OCR audit queue, XP correction with mandatory `AuditLog` reason.
21. **`/admin/scoring`** — Versioned Scoring Rule Configurator (cardio brackets, gym thresholds, daily cap, weekly bonuses, scaling mode) — publishes immutable `ScoringRuleVersion` snapshots.
22. **`/admin/squads` & `/admin/reports`** — Community moderation, abusive content review, squad suspension.
23. **`/admin/settings`** — Feature flags, maintenance mode, platform announcements, audit log explorer.

### 4.3 Mobile-First Wireframe Blueprint (`390px` Primary Viewport)

```text
+---------------------------------------+   +---------------------------------------+
| [Avatar] Hey, Aarav!       [Squad v] 🔔|   | Leaderboards          [My Squad v]    |
| "Showing up beats showing off"        |   | [Consistency*] [Improve] [XP] [Sport] |
+---------------------------------------+   +---------------------------------------+
|   WEEKLY CONSISTENCY      ( 4 / 5 )   |   |  [This Week (Mon-Sun)]   [Monthly]    |
|   [M✓] [T✓] [W·] [T✓] [F✓] [S○] [S○]  |   +---------------------------------------+
|   80% Target • +10 XP Bonus Unlocked  |   |  #1  Priya K.    4/4 Days   100%  ▲1  |
+---------------------------------------+   |  #1  Rohan M.    5/5 Days   100%  —   |
|  TODAY XP     WEEK XP     LEVEL 7     |   |  #3  Aarav (You) 4/5 Days    80%  ▲2  |
|   40 /100      152 XP    340/500 XP   |   |  #4  Sneha D.    2/3 Days    67%  ▼1  |
+---------------------------------------+   +---------------------------------------+
|  30-DAY PERSONAL IMPROVEMENT   +18.4% |   |  YOUR 12-WEEK CONSISTENCY GRID        |
|  [Sparkline vs prior 30d baseline]    |   |  [■][■][▣][■][■][□][■][■][■][▣][■][■] |
+---------------------------------------+   +---------------------------------------+
|  SQUAD PODIUM: "Morning Movers"   ->  |   |  SCORE FAIRNESS NOTE                  |
|  1. Priya (4/4 100%) 2. Rohan (5/5)   |   |  4/4 and 5/5 both earn 100%! Rest     |
+---------------------------------------+   |  days never hurt your rank.           |
|  [+ Log] [Challenge] [Share] [Invite] |   +---------------------------------------+
|  RECENT: Gym Push Day • 48m • +40 XP  |   |                                       |
+---------------------------------------+   +---------------------------------------+
|  Home   Ranks    (+)    Squad    Me   |   |  Home   Ranks    (+)    Squad    Me   |
+---------------------------------------+   +---------------------------------------+
```

---

## 5. Monorepo Directory Structure

```text
fitduel/
├── apps/
│   ├── api/                              # Express.js + TypeScript Modular REST API
│   │   ├── prisma/
│   │   │   ├── schema.prisma             # 34 Normalized PostgreSQL Models
│   │   │   └── seed.ts                   # Default ScoringRuleVersion v1 & Achievements
│   │   ├── src/
│   │   │   ├── config/                   # Zod-validated env, CORS, OpenAPI spec
│   │   │   ├── middleware/               # Auth, RBAC, RateLimit, Error, Audit
│   │   │   ├── modules/
│   │   │   │   ├── auth/                 # Register, Login, Google, Refresh, Sessions
│   │   │   │   ├── users/                # Profile, Onboarding, Measurements, Privacy
│   │   │   │   ├── activities/           # CRUD, Deduplication, Risk Scoring
│   │   │   │   ├── scoring/              # Pure Versioned XP Engine & Ledger Service
│   │   │   │   ├── leaderboards/         # 4 Leaderboard Engines & Snapshots
│   │   │   │   ├── squads/               # Squads, Invites, Social Feed, Reactions
│   │   │   │   ├── challenges/           # 8 Challenge Types & Progress Engine
│   │   │   │   ├── integrations/         # Strava, Lyfta, Hevy, OCR, CSV Adapters
│   │   │   │   ├── gamification/         # Levels & Achievements Evaluator
│   │   │   │   ├── notifications/        # In-App & Email Event Dispatcher
│   │   │   │   └── admin/                # Analytics, Moderation, Rule Versioning
│   │   │   ├── jobs/                     # BullMQ Workers (Webhooks, Resets, Digests)
│   │   │   ├── app.ts                    # Express Application Factory
│   │   │   └── server.ts                 # HTTP Entrypoint & Graceful Shutdown
│   │   └── tests/                        # Vitest Unit & Supertest Integration Suites
│   └── web/                              # Next.js App Router + Tailwind + PWA
│       ├── public/                       # Manifest icons, OG assets
│       └── src/
│           ├── app/
│           │   ├── (marketing)/          # Public Conversion Website
│           │   ├── (auth)/               # Auth & 5-Step Onboarding Wizard
│           │   ├── (app)/                # Mobile-First User Application
│           │   └── (admin)/              # RBAC Admin Console
│           ├── components/
│           │   ├── ui/                   # Design System Primitives (All 7 UI states)
│           │   ├── layout/               # Mobile Bottom Nav & Desktop Sidebar
│           │   ├── dashboard/            # Consistency Ring, XP Cards, Sparklines
│           │   ├── activities/           # Loggers, OCR/CSV Review, Set Builder
│           │   ├── leaderboards/         # 4-Tab Views, Heatmap Grid, Breakdown
│           │   ├── squads/               # Feed, WhatsApp Invites, Reactions
│           │   └── share/                # 1080x1080 & 1080x1920 Canvas Generators
│           ├── hooks/                    # TanStack Query & Auth Hooks
│           └── lib/                      # API Client, Formatters, Canvas Utils
├── packages/
│   └── shared/                           # Shared Types, Zod Contracts & Scoring Config
│       └── src/
│           ├── constants/                # Activity categories, levels, defaults
│           ├── scoring/                  # Versioned XP Rule Schema & Default v1 Table
│           ├── schemas/                  # Shared Zod Validation Schemas
│           └── types/                    # API Response & Domain DTOs
├── docker-compose.yml                    # Local PostgreSQL 16 + Redis 7 + MinIO S3
├── .env.example                          # Documented Environment Template
├── ARCHITECTURE.md                       # System, Scoring & UX Architecture
├── DATABASE_SCHEMA.md                    # ER Diagram & 34-Table Data Dictionary
├── API_DOCUMENTATION.md                  # REST /api/v1 Contract Specification
├── DEVELOPMENT_ROADMAP.md                # 6-Phase Milestones & Verification Gates
├── PROJECT_STATUS.md                     # Live Phase & Module Completion Tracker
├── CHANGELOG.md                          # Versioned Engineering Changelog
└── README.md                             # Setup, Scripts & Architecture Entry
```
