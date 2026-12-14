# FitDuel — PostgreSQL Database Schema & ER Architecture

This document defines the normalized **PostgreSQL 16 + Prisma** database design covering all **34 core domain models** required across Authentication, Fitness Profiles, Unified Activities, Versioned XP Ledger, Four Leaderboards, Squads & Social Accountability, Challenges, External Integrations, Gamification, Notifications, Anti-Cheat Moderation, and Admin Governance.

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    User ||--o| UserProfile : "has"
    User ||--o{ UserGoal : "sets"
    User ||--o{ UserMeasurement : "tracks_private"
    User ||--o| UserPreference : "configures"
    User ||--o| NotificationPreference : "configures"
    User ||--o| AdminUser : "elevated_as"
    User ||--o{ Session : "authenticates"
    User ||--o{ Friend : "connects"

    User ||--o{ SquadMember : "joins"
    Squad ||--o{ SquadMember : "contains"
    Squad ||--o{ SquadInvitation : "issues"

    User ||--o{ Activity : "performs"
    Activity ||--o| ActivityMetric : "measures"
    Activity ||--o{ ActivityExercise : "includes"
    ActivityExercise ||--o{ ExerciseSet : "logs"
    Activity ||--o{ ActivitySource : "originates_from"
    ActivityImport ||--o{ ActivitySource : "produces"
    Activity ||--o{ ActivityDeduplication : "canonical_for"
    Activity ||--o{ ActivityReaction : "receives"
    Activity ||--o{ ActivityComment : "discusses"

    ScoringRule ||--o{ ScoringRuleVersion : "versions"
    User ||--o{ XPTransaction : "earns"
    Activity ||--o{ XPTransaction : "generates"
    ScoringRuleVersion ||--o{ XPTransaction : "governs"

    Leaderboard ||--o{ LeaderboardEntry : "ranks"
    Leaderboard ||--o{ LeaderboardSnapshot : "archives"
    ScoringRuleVersion ||--o{ LeaderboardSnapshot : "stamps"
    User ||--o{ PersonalBaseline : "calibrates"

    Challenge ||--o{ ChallengeParticipant : "enrolls"
    Squad ||--o{ Challenge : "hosts"
    User ||--o{ ChallengeParticipant : "competes"

    Achievement ||--o{ UserAchievement : "unlocks"
    User ||--o{ UserAchievement : "achieves"

    User ||--o{ IntegrationAccount : "connects"
    IntegrationAccount ||--o{ WebhookEvent : "emits"

    User ||--o{ Notification : "receives"
    User ||--o{ Report : "submits"
    User ||--o{ AuditLog : "recorded_in"
```

---

## 2. Complete Data Dictionary (34 Normalized Models + Social Sub-Entities)

### 2.1 Identity, Onboarding & Privacy Domain
1. **`User`** — Root identity table (`id` UUID, `email` unique case-insensitive, `username` unique, `passwordHash` nullable for pure OAuth, `googleId` unique nullable, `emailVerifiedAt`, `accountStatus` [`ACTIVE`, `SUSPENDED`, `PENDING_DELETION`], `onboardingStep` `0..5`, `onboardingCompletedAt`, `totalXp`, `currentLevel`, `deletedAt` soft-delete, UTC `createdAt`/`updatedAt`).
2. **`UserProfile`** — Demographic & fitness baseline (`userId` PK/FK, `fullName`, `avatarUrl`, `bio`, `dateOfBirth`, `gender`, `country`, `city`, `preferredLanguage`, `timezone` default `'Asia/Kolkata'`, `timezoneUpdatedAt` for 7-day anti-cheat cooldown, `fitnessExperience`, `fitnessLevel`, `primaryGoal`, `preferredActivities[]`).
3. **`UserGoal`** — Effective-dated weekly active-day targets (`id`, `userId`, `weeklyActiveDaysTarget` `1..7`, `effectiveFromWeek` ISO Monday date, `isActive`). Enforces Monday-effective target changes so users cannot lower targets on Sunday night to game Consistency %.
4. **`UserMeasurement`** — Strictly **private by default** anthropometric & strength snapshots (`id`, `userId`, `recordedAt`, `heightCm`, `weightKg`, `waistCm`, `bodyFatPct`, `chestCm`, `hipsCm`, `bicepCm`, `notes`, `isPublic` hardcoded default `false`).
5. **`UserPreference`** — Fine-grained privacy & display controls (`userId` PK/FK, `profileVisibility` [`PUBLIC`, `SQUADS_ONLY`, `PRIVATE`], `defaultActivityVisibility`, `hideExactLocation` default `true`, `hideBodyMeasurements` default `true`, `distanceUnit` [`KM`, `MI`], `weightUnit` [`KG`, `LB`]).
6. **`Session`** — Device-aware refresh token store (`id`, `userId`, `refreshTokenHash` unique, `userAgent`, `ipAddress`, `deviceName`, `expiresAt`, `revokedAt`, `lastUsedAt`). Enables 1-click **Logout from all devices** and refresh-token rotation detection.
7. **`Friend`** — Bidirectional social graph (`id`, `requesterId`, `addresseeId`, `status` [`PENDING`, `ACCEPTED`, `BLOCKED`], unique `(requesterId, addresseeId)`).

### 2.2 Squads & Social Accountability Domain
8. **`Squad`** — Private friend group or fitness community (`id`, `name`, `slug` unique, `description`, `avatarUrl`, `privacy` [`PRIVATE`, `INVITE_ONLY`, `PUBLIC_COMMUNITY`], `ownerId`, `minRecommendedMembers` default `4`, `maxMembers` default `15`, `status`, `deletedAt`).
9. **`SquadMember`** — Membership & role (`id`, `squadId`, `userId`, `role` [`OWNER`, `ADMIN`, `MEMBER`], `joinedAt`, `leftAt`, unique `(squadId, userId)`).
10. **`SquadInvitation`** — Expiring WhatsApp/link invite tokens (`id`, `squadId`, `invitedByUserId`, `invitedEmail`, `token` unique cryptographic slug, `maxUses`, `usesCount`, `expiresAt`, `status` [`ACTIVE`, `EXPIRED`, `REVOKED`]).

### 2.3 Unified Activity, Ingestion & Deduplication Domain
11. **`Activity`** — Canonical workout record (`id`, `userId`, `category` [11 enum types], `title`, `description`, `utcStartAt`, `utcEndAt`, `timezoneAtCreation`, `localDate` `YYYY-MM-DD`, `durationSeconds`, `visibility`, `verificationStatus` [`API_VERIFIED`, `SCREENSHOT_CONFIRMED`, `MANUAL_ATTESTED`, `FLAGGED_PENDING_REVIEW`, `REJECTED`], `riskScore` `0..100`, `riskFlags[]`, `awardedXp`, `isPersonalBest`, `imageUrls[]`, `contentFingerprint` for exact duplicate prevention, `deletedAt`).
    - *Key Indexes*: `(userId, localDate, category)` for instant daily XP aggregation; `(userId, utcStartAt)` for ±15m overlap deduplication.
12. **`ActivityMetric`** — Category-specific normalized metrics (`activityId` PK/FK, `distanceMeters`, `elevationGainMeters`, `avgPaceSecPerKm`, `avgSpeedKmh`, `avgHeartRateBpm`, `maxHeartRateBpm`, `caloriesKcal` informational-only, `lapsOrRounds`, `poolLengthMeters`, `sportSubType`, `gpsPolylineSanitized` with start/end privacy clipping).
13. **`ActivityExercise`** — Ordered exercise block within Gym or Home workouts (`id`, `activityId`, `orderIndex`, `exerciseCode`, `exerciseName`, `muscleGroup`, `notes`).
14. **`ExerciseSet`** — Individual set data (`id`, `activityExerciseId`, `setNumber`, `isWarmup` default `false`, `reps`, `weightKg`, `durationSeconds`, `rpe`, `estimated1RmKg`, `isPersonalBest` default `false`).
15. **`ActivityImport`** — Batch/file upload job for Screenshot OCR or CSV imports (`id`, `userId`, `importType` [`SCREENSHOT_OCR`, `CSV_UPLOAD`, `PROVIDER_SYNC`], `status` [`EXTRACTED_AWAITING_CONFIRMATION`, `CONFIRMED`, `FAILED`, `CANCELLED`], `storageKey`, `fileSha256` to detect repeated screenshot submissions, `extractedPayload` JSONB, `validationErrors` JSONB, `confirmedAt`).
16. **`ActivitySource`** — Provenance link between canonical `Activity` and external provider or import (`id`, `activityId`, `provider` [`MANUAL`, `STRAVA`, `LYFTA`, `HEVY`, `SCREENSHOT_OCR`, `CSV`], `externalActivityId`, `importId`, `rawMetadata` JSONB).
    - *Database Constraint*: `@@unique([provider, externalActivityId])` **guarantees at the PostgreSQL constraint level that an external provider activity can never be imported twice**.
17. **`ActivityDeduplication`** — Audit & review queue for cross-provider overlaps (`id`, `userId`, `canonicalActivityId`, `duplicateSourceProvider`, `duplicateExternalId`, `similarityScore`, `resolution` [`AUTO_MERGED`, `PENDING_USER_REVIEW`, `CONFIRMED_SEPARATE`, `MERGED_BY_USER`], `matchDetails` JSONB).
18. **`ActivityReaction` & `ActivityComment`** — Lightweight squad encouragement (`LIKE`, `FIRE`, `STRONG`, `CLAP`, `CONSISTENT`) and accountability comments with soft-delete moderation.

### 2.4 Versioned XP Engine & Immutable Audit Ledger
19. **`ScoringRule`** — Named logical rule domain (`id`, `code` unique e.g. `'GLOBAL_XP_RULES'`, `name`, `description`, `activeVersionId`).
20. **`ScoringRuleVersion`** — Immutable JSONB + typed rule snapshot (`id`, `scoringRuleId`, `versionNumber`, `dailyXpCap` default `100`, `minActiveDayXp` default `10`, `distanceScalingMode` [`STEP_BRACKET`, `PIECEWISE_LINEAR`], `weeklyBonusMode` [`HIGHEST_TIER`, `CUMULATIVE`], `rulesConfig` JSONB containing all category brackets, `changeReason`, `createdByAdminId`, `effectiveFrom`, unique `(scoringRuleId, versionNumber)`).
21. **`XPTransaction`** — Append-only immutable double-entry XP ledger (`id`, `userId`, `activityId` nullable, `scoringRuleVersionId`, `transactionType` [`ACTIVITY_AWARD`, `DAILY_RECALC_ADJUSTMENT`, `WEEKLY_CONSISTENCY_BONUS`, `CHALLENGE_REWARD`, `ACTIVITY_REVERSAL`, `ADMIN_ADJUSTMENT`], `localDate`, `isoWeekKey` e.g. `'2026-W51'`, `deltaXp` signed integer, `runningTotalXp`, `idempotencyKey` unique, `calculationBreakdown` JSONB, `createdAt`).
    - *Zero Duplicate Guarantee*: `idempotencyKey` (e.g., `weekly_bonus:userId:2026-W51:tier_5`) makes duplicate weekly bonus awards mathematically impossible even under concurrent requests.

### 2.5 Four Leaderboards & Personal Baselines
22. **`Leaderboard`** — Registry of global, squad, or challenge leaderboard definitions (`id`, `boardType` [`CONSISTENCY`, `IMPROVEMENT`, `ACHIEVEMENT`, `ACTIVITY_SPECIFIC`], `activityCategory` nullable, `scope` [`SQUAD`, `CHALLENGE`, `GLOBAL`], `squadId` nullable, `periodType` [`DAILY`, `WEEKLY`, `MONTHLY`, `ALL_TIME`]).
23. **`LeaderboardEntry`** — Materialized current-period standing (`id`, `leaderboardId`, `periodKey` e.g. `'2026-W51'`, `userId`, `rank`, `previousRank`, `rankDelta`, `scoreValue` Decimal, `activeDays`, `targetDays`, `xpEarned`, `metricValue`, `scoreBreakdown` JSONB, `updatedAt`, unique `(leaderboardId, periodKey, userId)`).
24. **`LeaderboardSnapshot`** — Immutable historical period archive frozen at weekly/monthly close (`id`, `leaderboardId`, `periodKey`, `scoringRuleVersionId`, `rankingsPayload` JSONB, `closedAt`, unique `(leaderboardId, periodKey)`).
25. **`PersonalBaseline`** — Rolling 30-day & exercise-level baseline snapshots (`id`, `userId`, `category` nullable for overall, `exerciseCode` nullable, `windowStartDate`, `windowEndDate`, `qualifyingWorkoutsCount`, `baselineNormalizedWeeklyXp`, `baselineDistanceMeters`, `baselineWorkingSets`, `baselineBest1RmKg`, `isUnlocked`, `computedAt`).

### 2.6 Challenges, Gamification, Integrations, Notifications & Governance
26. **`Challenge`** — Flexible private squad or community challenge (`id`, `creatorId`, `squadId` nullable, `challengeType` [8 enum types], `title`, `description`, `startDate`, `endDate`, `eligibleCategories[]`, `targetValue`, `maxParticipants`, `requireVerifiedSource`, `scoringConfig` JSONB, `rewardXp`, `badgeCode`, `visibility`, `status`).
27. **`ChallengeParticipant`** — Enrollment & live progress (`id`, `challengeId`, `userId`, `currentProgress`, `rank`, `isCompleted`, `completedAt`, `joinedAt`, unique `(challengeId, userId)`).
28. **`Achievement`** — Configurable badge catalog (`id`, `code` unique, `category` [`CONSISTENCY`, `IMPROVEMENT`, `SOCIAL`, `ACTIVITY`], `name`, `description`, `iconKey`, `criteriaConfig` JSONB, `xpReward`, `isActive`).
29. **`UserAchievement`** — Unlocked badge record (`id`, `userId`, `achievementId`, `unlockedAt`, `contextMetadata` JSONB, unique `(userId, achievementId)`).
30. **`Notification`** — In-app & email notification log (`id`, `userId`, `type`, `title`, `body`, `actionUrl`, `metadata` JSONB, `readAt`, `emailSentAt`, `createdAt`).
31. **`NotificationPreference`** — Per-channel opt-in controls (`userId` PK/FK, `inAppSquadActivity`, `inAppReactions`, `inAppChallenges`, `inAppLeaderboards`, `emailWeeklyReport`, `emailSquadSummary`, `emailChallengeReminders`, `quietHoursStart`, `quietHoursEnd`).
32. **`IntegrationAccount`** — Encrypted third-party provider credentials (`id`, `userId`, `provider` [`STRAVA`, `LYFTA`, `HEVY`], `externalAthleteId`, `accessTokenEncrypted`, `refreshTokenEncrypted`, `apiKeyEncrypted`, `tokenExpiresAt`, `scopes[]`, `status`, `lastSyncedAt`, unique `(userId, provider)` and unique `(provider, externalAthleteId)`).
33. **`WebhookEvent`** — Idempotent incoming webhook queue (`id`, `provider`, `externalEventId` unique, `eventType`, `payload` JSONB, `signatureVerified`, `processingStatus`, `processedAt`, `errorMessage`, `receivedAt`).
34. **`Report`, `AuditLog` & `AdminUser`** —
    - `AdminUser`: (`id`, `userId` unique, `role` [`SUPER_ADMIN`, `ADMIN`, `MODERATOR`], `permissions[]`, `grantedById`, `isActive`).
    - `Report`: (`id`, `reporterId`, `targetType` [`USER`, `ACTIVITY`, `SQUAD`, `COMMENT`], `targetId`, `reason`, `details`, `status` [`OPEN`, `UNDER_REVIEW`, `RESOLVED`, `DISMISSED`], `resolvedByAdminId`, `resolutionNotes`).
    - `AuditLog`: (`id`, `actorUserId`, `actorAdminId`, `action`, `entityType`, `entityId`, `beforeState` JSONB, `afterState` JSONB, `ipAddress`, `reason`, `createdAt`).

---

## 3. Data Integrity, Retention & Timezone Policies

1. **UTC Persistence + Locked Local Date**: Every timestamp column is `TIMESTAMPTZ` stored in UTC. Activities additionally persist `localDate` (`YYYY-MM-DD`) and `timezoneAtCreation` (IANA identifier, default `Asia/Kolkata`) so weekly Monday–Sunday buckets remain deterministic across DST or travel.
2. **Soft Deletion & Cascade Recalculation**: User accounts, squads, activities, and comments use `deletedAt`. Soft-deleting an `Activity` executes inside a single Prisma `$transaction` that marks `deletedAt`, re-aggregates the user's `(userId, localDate)` XP bucket, writes a reversing `XPTransaction`, and refreshes active leaderboard entries.
3. **GDPR / Provider Compliance Deletion**: Disconnecting Strava/Lyfta/Hevy or requesting account deletion purges raw provider payloads, encrypted OAuth tokens, and private GPS polylines within the mandated retention window while recording an anonymized `AuditLog` entry.
