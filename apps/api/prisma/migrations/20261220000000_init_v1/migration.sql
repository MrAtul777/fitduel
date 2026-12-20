-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'PENDING_DELETION');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'NON_BINARY', 'PREFER_NOT_TO_SAY');

-- CreateEnum
CREATE TYPE "FitnessExperience" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "FitnessLevel" AS ENUM ('STARTER', 'MODERATE', 'ATHLETIC');

-- CreateEnum
CREATE TYPE "FitnessGoalType" AS ENUM ('BUILD_MUSCLE', 'LOSE_FAT', 'IMPROVE_STAMINA', 'IMPROVE_STRENGTH', 'MAINTAIN_FITNESS', 'IMPROVE_FLEXIBILITY', 'BUILD_CONSISTENCY', 'GENERAL_HEALTH');

-- CreateEnum
CREATE TYPE "VisibilityScope" AS ENUM ('PUBLIC', 'SQUADS_ONLY', 'PRIVATE');

-- CreateEnum
CREATE TYPE "DistanceUnit" AS ENUM ('KM', 'MI');

-- CreateEnum
CREATE TYPE "WeightUnit" AS ENUM ('KG', 'LB');

-- CreateEnum
CREATE TYPE "FriendStatus" AS ENUM ('PENDING', 'ACCEPTED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "SquadPrivacy" AS ENUM ('PRIVATE', 'INVITE_ONLY', 'PUBLIC_COMMUNITY');

-- CreateEnum
CREATE TYPE "SquadStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "SquadRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER');

-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "ActivityCategory" AS ENUM ('RUNNING', 'WALKING', 'CYCLING', 'GYM_WEIGHT_TRAINING', 'HOME_WORKOUT', 'YOGA_MOBILITY', 'HIIT', 'SWIMMING', 'HIKING', 'SPORTS', 'OTHER');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('API_VERIFIED', 'SCREENSHOT_CONFIRMED', 'MANUAL_ATTESTED', 'FLAGGED_PENDING_REVIEW', 'REJECTED');

-- CreateEnum
CREATE TYPE "ActivityProvider" AS ENUM ('MANUAL', 'STRAVA', 'LYFTA', 'HEVY', 'SCREENSHOT_OCR', 'CSV');

-- CreateEnum
CREATE TYPE "ImportType" AS ENUM ('SCREENSHOT_OCR', 'CSV_UPLOAD', 'PROVIDER_SYNC');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('EXTRACTED_AWAITING_CONFIRMATION', 'CONFIRMED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DeduplicationResolution" AS ENUM ('AUTO_MERGED', 'PENDING_USER_REVIEW', 'CONFIRMED_SEPARATE', 'MERGED_BY_USER');

-- CreateEnum
CREATE TYPE "ReactionType" AS ENUM ('LIKE', 'FIRE', 'STRONG', 'CLAP', 'CONSISTENT');

-- CreateEnum
CREATE TYPE "DistanceScalingMode" AS ENUM ('STEP_BRACKET', 'PIECEWISE_LINEAR');

-- CreateEnum
CREATE TYPE "WeeklyBonusMode" AS ENUM ('HIGHEST_TIER', 'CUMULATIVE');

-- CreateEnum
CREATE TYPE "XPTransactionType" AS ENUM ('ACTIVITY_AWARD', 'DAILY_RECALC_ADJUSTMENT', 'WEEKLY_CONSISTENCY_BONUS', 'CHALLENGE_REWARD', 'ACHIEVEMENT_REWARD', 'ACTIVITY_REVERSAL', 'ADMIN_ADJUSTMENT');

-- CreateEnum
CREATE TYPE "LeaderboardType" AS ENUM ('CONSISTENCY', 'IMPROVEMENT', 'ACHIEVEMENT', 'ACTIVITY_SPECIFIC');

-- CreateEnum
CREATE TYPE "LeaderboardScope" AS ENUM ('SQUAD', 'CHALLENGE', 'GLOBAL');

-- CreateEnum
CREATE TYPE "LeaderboardPeriod" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'ALL_TIME');

-- CreateEnum
CREATE TYPE "ChallengeType" AS ENUM ('WEEKLY_CONSISTENCY', 'MONTHLY_CONSISTENCY', 'RUNNING_DISTANCE', 'WALKING_DISTANCE', 'GYM_CONSISTENCY', 'PERSONAL_IMPROVEMENT', 'SQUAD_VS_SQUAD', 'CUSTOM_ACTIVITY');

-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AchievementCategory" AS ENUM ('CONSISTENCY', 'IMPROVEMENT', 'SOCIAL', 'ACTIVITY');

-- CreateEnum
CREATE TYPE "IntegrationProvider" AS ENUM ('STRAVA', 'LYFTA', 'HEVY');

-- CreateEnum
CREATE TYPE "IntegrationStatus" AS ENUM ('CONNECTED', 'TOKEN_EXPIRED', 'DISCONNECTED', 'ERROR');

-- CreateEnum
CREATE TYPE "WebhookProcessingStatus" AS ENUM ('RECEIVED', 'PROCESSING', 'PROCESSED', 'IGNORED', 'FAILED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('SQUAD_MEMBER_JOINED', 'SQUAD_WORKOUT_COMPLETED', 'ACTIVITY_REACTION', 'ACTIVITY_COMMENT', 'CHALLENGE_STARTED', 'CHALLENGE_ENDING_SOON', 'LEADERBOARD_UPDATED', 'WEEKLY_TARGET_ACHIEVED', 'PERSONAL_BEST_ACHIEVED', 'SQUAD_INVITATION', 'ACHIEVEMENT_UNLOCKED', 'SYSTEM_ANNOUNCEMENT');

-- CreateEnum
CREATE TYPE "ReportTargetType" AS ENUM ('USER', 'ACTIVITY', 'SQUAD', 'COMMENT');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'MODERATOR');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "username" VARCHAR(30) NOT NULL,
    "passwordHash" VARCHAR(255),
    "googleId" VARCHAR(128),
    "emailVerifiedAt" TIMESTAMPTZ(6),
    "emailVerifyTokenHash" VARCHAR(128),
    "passwordResetHash" VARCHAR(128),
    "passwordResetExpires" TIMESTAMPTZ(6),
    "accountStatus" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "onboardingStep" INTEGER NOT NULL DEFAULT 0,
    "onboardingCompletedAt" TIMESTAMPTZ(6),
    "totalXp" INTEGER NOT NULL DEFAULT 0,
    "currentLevel" INTEGER NOT NULL DEFAULT 1,
    "deletedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserProfile" (
    "userId" UUID NOT NULL,
    "fullName" VARCHAR(100) NOT NULL,
    "avatarUrl" VARCHAR(500),
    "bio" VARCHAR(280),
    "dateOfBirth" DATE,
    "gender" "Gender",
    "country" VARCHAR(80) NOT NULL DEFAULT 'IN',
    "city" VARCHAR(80),
    "preferredLanguage" VARCHAR(16) NOT NULL DEFAULT 'en',
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    "timezoneUpdatedAt" TIMESTAMPTZ(6),
    "fitnessExperience" "FitnessExperience" NOT NULL DEFAULT 'BEGINNER',
    "fitnessLevel" "FitnessLevel" NOT NULL DEFAULT 'STARTER',
    "primaryGoal" "FitnessGoalType" NOT NULL DEFAULT 'BUILD_CONSISTENCY',
    "preferredActivities" "ActivityCategory"[],
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "UserGoal" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "weeklyActiveDaysTarget" INTEGER NOT NULL DEFAULT 4,
    "effectiveFromWeek" VARCHAR(10) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserGoal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserMeasurement" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "recordedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "heightCm" DECIMAL(5,2),
    "weightKg" DECIMAL(5,2),
    "waistCm" DECIMAL(5,2),
    "bodyFatPct" DECIMAL(4,2),
    "chestCm" DECIMAL(5,2),
    "hipsCm" DECIMAL(5,2),
    "bicepCm" DECIMAL(5,2),
    "notes" VARCHAR(500),
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserMeasurement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "userId" UUID NOT NULL,
    "profileVisibility" "VisibilityScope" NOT NULL DEFAULT 'SQUADS_ONLY',
    "defaultActivityVisibility" "VisibilityScope" NOT NULL DEFAULT 'SQUADS_ONLY',
    "hideExactLocation" BOOLEAN NOT NULL DEFAULT true,
    "hideBodyMeasurements" BOOLEAN NOT NULL DEFAULT true,
    "distanceUnit" "DistanceUnit" NOT NULL DEFAULT 'KM',
    "weightUnit" "WeightUnit" NOT NULL DEFAULT 'KG',
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "refreshTokenHash" VARCHAR(128) NOT NULL,
    "userAgent" VARCHAR(500),
    "ipAddress" VARCHAR(64),
    "deviceName" VARCHAR(120),
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "revokedAt" TIMESTAMPTZ(6),
    "lastUsedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Friend" (
    "id" UUID NOT NULL,
    "requesterId" UUID NOT NULL,
    "addresseeId" UUID NOT NULL,
    "status" "FriendStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Friend_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Squad" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "avatarUrl" VARCHAR(500),
    "privacy" "SquadPrivacy" NOT NULL DEFAULT 'INVITE_ONLY',
    "status" "SquadStatus" NOT NULL DEFAULT 'ACTIVE',
    "ownerId" UUID NOT NULL,
    "minRecommendedMembers" INTEGER NOT NULL DEFAULT 4,
    "maxMembers" INTEGER NOT NULL DEFAULT 15,
    "deletedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Squad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SquadMember" (
    "id" UUID NOT NULL,
    "squadId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" "SquadRole" NOT NULL DEFAULT 'MEMBER',
    "joinedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMPTZ(6),

    CONSTRAINT "SquadMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SquadInvitation" (
    "id" UUID NOT NULL,
    "squadId" UUID NOT NULL,
    "invitedByUserId" UUID NOT NULL,
    "invitedEmail" VARCHAR(255),
    "token" VARCHAR(96) NOT NULL,
    "maxUses" INTEGER NOT NULL DEFAULT 15,
    "usesCount" INTEGER NOT NULL DEFAULT 0,
    "status" "InvitationStatus" NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SquadInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "category" "ActivityCategory" NOT NULL,
    "title" VARCHAR(140) NOT NULL,
    "description" VARCHAR(2000),
    "utcStartAt" TIMESTAMPTZ(6) NOT NULL,
    "utcEndAt" TIMESTAMPTZ(6) NOT NULL,
    "timezoneAtCreation" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    "localDate" VARCHAR(10) NOT NULL,
    "isoWeekKey" VARCHAR(10) NOT NULL,
    "durationSeconds" INTEGER NOT NULL,
    "visibility" "VisibilityScope" NOT NULL DEFAULT 'SQUADS_ONLY',
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'MANUAL_ATTESTED',
    "riskScore" INTEGER NOT NULL DEFAULT 0,
    "riskFlags" TEXT[],
    "appealNotes" VARCHAR(1000),
    "awardedXp" INTEGER NOT NULL DEFAULT 0,
    "isPersonalBest" BOOLEAN NOT NULL DEFAULT false,
    "imageUrls" TEXT[],
    "contentFingerprint" VARCHAR(128) NOT NULL,
    "deletedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityMetric" (
    "activityId" UUID NOT NULL,
    "distanceMeters" DECIMAL(10,2),
    "elevationGainMeters" DECIMAL(8,2),
    "avgPaceSecPerKm" INTEGER,
    "avgSpeedKmh" DECIMAL(6,2),
    "avgHeartRateBpm" INTEGER,
    "maxHeartRateBpm" INTEGER,
    "caloriesKcal" INTEGER,
    "lapsOrRounds" INTEGER,
    "poolLengthMeters" INTEGER,
    "sportSubType" VARCHAR(60),
    "gpsPolylineSanitized" TEXT,

    CONSTRAINT "ActivityMetric_pkey" PRIMARY KEY ("activityId")
);

-- CreateTable
CREATE TABLE "ActivityExercise" (
    "id" UUID NOT NULL,
    "activityId" UUID NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "exerciseCode" VARCHAR(80) NOT NULL,
    "exerciseName" VARCHAR(120) NOT NULL,
    "muscleGroup" VARCHAR(60),
    "notes" VARCHAR(500),

    CONSTRAINT "ActivityExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExerciseSet" (
    "id" UUID NOT NULL,
    "activityExerciseId" UUID NOT NULL,
    "setNumber" INTEGER NOT NULL,
    "isWarmup" BOOLEAN NOT NULL DEFAULT false,
    "reps" INTEGER,
    "weightKg" DECIMAL(6,2),
    "durationSeconds" INTEGER,
    "rpe" DECIMAL(3,1),
    "estimated1RmKg" DECIMAL(7,2),
    "isPersonalBest" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ExerciseSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityImport" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "importType" "ImportType" NOT NULL,
    "status" "ImportStatus" NOT NULL DEFAULT 'EXTRACTED_AWAITING_CONFIRMATION',
    "storageKey" VARCHAR(500),
    "fileSha256" VARCHAR(64),
    "extractedPayload" JSONB NOT NULL,
    "validationErrors" JSONB,
    "confirmedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ActivityImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivitySource" (
    "id" UUID NOT NULL,
    "activityId" UUID NOT NULL,
    "provider" "ActivityProvider" NOT NULL,
    "externalActivityId" VARCHAR(128),
    "importId" UUID,
    "rawMetadata" JSONB,
    "syncedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivitySource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityDeduplication" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "canonicalActivityId" UUID NOT NULL,
    "duplicateSourceProvider" "ActivityProvider" NOT NULL,
    "duplicateExternalId" VARCHAR(128),
    "similarityScore" DECIMAL(4,3) NOT NULL,
    "resolution" "DeduplicationResolution" NOT NULL DEFAULT 'PENDING_USER_REVIEW',
    "matchDetails" JSONB NOT NULL,
    "resolvedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityDeduplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityReaction" (
    "id" UUID NOT NULL,
    "activityId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "reactionType" "ReactionType" NOT NULL DEFAULT 'LIKE',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityReaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityComment" (
    "id" UUID NOT NULL,
    "activityId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "body" VARCHAR(600) NOT NULL,
    "deletedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ActivityComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoringRule" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500),
    "activeVersionId" UUID,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ScoringRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoringRuleVersion" (
    "id" UUID NOT NULL,
    "scoringRuleId" UUID NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "dailyXpCap" INTEGER NOT NULL DEFAULT 100,
    "minActiveDayXp" INTEGER NOT NULL DEFAULT 10,
    "distanceScalingMode" "DistanceScalingMode" NOT NULL DEFAULT 'PIECEWISE_LINEAR',
    "weeklyBonusMode" "WeeklyBonusMode" NOT NULL DEFAULT 'HIGHEST_TIER',
    "rulesConfig" JSONB NOT NULL,
    "changeReason" VARCHAR(500) NOT NULL,
    "createdByAdminId" UUID,
    "effectiveFrom" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScoringRuleVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "XPTransaction" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "activityId" UUID,
    "scoringRuleVersionId" UUID NOT NULL,
    "transactionType" "XPTransactionType" NOT NULL,
    "localDate" VARCHAR(10) NOT NULL,
    "isoWeekKey" VARCHAR(10) NOT NULL,
    "deltaXp" INTEGER NOT NULL,
    "runningTotalXp" INTEGER NOT NULL,
    "idempotencyKey" VARCHAR(180) NOT NULL,
    "calculationBreakdown" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "XPTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Leaderboard" (
    "id" UUID NOT NULL,
    "boardType" "LeaderboardType" NOT NULL,
    "activityCategory" "ActivityCategory",
    "scope" "LeaderboardScope" NOT NULL,
    "squadId" UUID,
    "periodType" "LeaderboardPeriod" NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Leaderboard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaderboardEntry" (
    "id" UUID NOT NULL,
    "leaderboardId" UUID NOT NULL,
    "periodKey" VARCHAR(20) NOT NULL,
    "userId" UUID NOT NULL,
    "rank" INTEGER NOT NULL,
    "previousRank" INTEGER,
    "rankDelta" INTEGER NOT NULL DEFAULT 0,
    "scoreValue" DECIMAL(10,2) NOT NULL,
    "activeDays" INTEGER NOT NULL DEFAULT 0,
    "targetDays" INTEGER NOT NULL DEFAULT 4,
    "xpEarned" INTEGER NOT NULL DEFAULT 0,
    "metricValue" DECIMAL(12,2),
    "scoreBreakdown" JSONB NOT NULL,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "LeaderboardEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaderboardSnapshot" (
    "id" UUID NOT NULL,
    "leaderboardId" UUID NOT NULL,
    "periodKey" VARCHAR(20) NOT NULL,
    "scoringRuleVersionId" UUID NOT NULL,
    "rankingsPayload" JSONB NOT NULL,
    "closedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeaderboardSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonalBaseline" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "category" "ActivityCategory",
    "exerciseCode" VARCHAR(80),
    "windowStartDate" VARCHAR(10) NOT NULL,
    "windowEndDate" VARCHAR(10) NOT NULL,
    "qualifyingWorkoutsCount" INTEGER NOT NULL DEFAULT 0,
    "baselineNormalizedWeeklyXp" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "baselineDistanceMeters" DECIMAL(12,2),
    "baselineWorkingSets" INTEGER,
    "baselineBest1RmKg" DECIMAL(7,2),
    "isUnlocked" BOOLEAN NOT NULL DEFAULT false,
    "computedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonalBaseline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Challenge" (
    "id" UUID NOT NULL,
    "creatorId" UUID NOT NULL,
    "squadId" UUID,
    "challengeType" "ChallengeType" NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(1000),
    "startDate" TIMESTAMPTZ(6) NOT NULL,
    "endDate" TIMESTAMPTZ(6) NOT NULL,
    "eligibleCategories" "ActivityCategory"[],
    "targetValue" DECIMAL(10,2),
    "maxParticipants" INTEGER NOT NULL DEFAULT 50,
    "requireVerifiedSource" BOOLEAN NOT NULL DEFAULT false,
    "scoringConfig" JSONB NOT NULL,
    "rewardXp" INTEGER NOT NULL DEFAULT 0,
    "badgeCode" VARCHAR(64),
    "visibility" "VisibilityScope" NOT NULL DEFAULT 'SQUADS_ONLY',
    "status" "ChallengeStatus" NOT NULL DEFAULT 'UPCOMING',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChallengeParticipant" (
    "id" UUID NOT NULL,
    "challengeId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "currentProgress" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "rank" INTEGER,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMPTZ(6),
    "joinedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ChallengeParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Achievement" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "category" "AchievementCategory" NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "iconKey" VARCHAR(64) NOT NULL,
    "criteriaConfig" JSONB NOT NULL,
    "xpReward" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Achievement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserAchievement" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "achievementId" UUID NOT NULL,
    "unlockedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "contextMetadata" JSONB,

    CONSTRAINT "UserAchievement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "body" VARCHAR(500) NOT NULL,
    "actionUrl" VARCHAR(300),
    "metadata" JSONB,
    "readAt" TIMESTAMPTZ(6),
    "emailSentAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "userId" UUID NOT NULL,
    "inAppSquadActivity" BOOLEAN NOT NULL DEFAULT true,
    "inAppReactions" BOOLEAN NOT NULL DEFAULT true,
    "inAppChallenges" BOOLEAN NOT NULL DEFAULT true,
    "inAppLeaderboards" BOOLEAN NOT NULL DEFAULT true,
    "emailWeeklyReport" BOOLEAN NOT NULL DEFAULT true,
    "emailSquadSummary" BOOLEAN NOT NULL DEFAULT true,
    "emailChallengeReminders" BOOLEAN NOT NULL DEFAULT true,
    "quietHoursStart" VARCHAR(5),
    "quietHoursEnd" VARCHAR(5),

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "IntegrationAccount" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "provider" "IntegrationProvider" NOT NULL,
    "externalAthleteId" VARCHAR(128) NOT NULL,
    "accessTokenEncrypted" TEXT,
    "refreshTokenEncrypted" TEXT,
    "apiKeyEncrypted" TEXT,
    "tokenExpiresAt" TIMESTAMPTZ(6),
    "scopes" TEXT[],
    "status" "IntegrationStatus" NOT NULL DEFAULT 'CONNECTED',
    "lastSyncedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "IntegrationAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookEvent" (
    "id" UUID NOT NULL,
    "provider" "IntegrationProvider" NOT NULL,
    "integrationAccountId" UUID,
    "externalEventId" VARCHAR(160) NOT NULL,
    "eventType" VARCHAR(80) NOT NULL,
    "payload" JSONB NOT NULL,
    "signatureVerified" BOOLEAN NOT NULL DEFAULT false,
    "processingStatus" "WebhookProcessingStatus" NOT NULL DEFAULT 'RECEIVED',
    "processedAt" TIMESTAMPTZ(6),
    "errorMessage" VARCHAR(1000),
    "receivedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'MODERATOR',
    "permissions" TEXT[],
    "grantedById" UUID,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Report" (
    "id" UUID NOT NULL,
    "reporterId" UUID NOT NULL,
    "targetType" "ReportTargetType" NOT NULL,
    "targetId" UUID NOT NULL,
    "reason" VARCHAR(120) NOT NULL,
    "details" VARCHAR(1500),
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolvedByAdminId" UUID,
    "resolutionNotes" VARCHAR(1000),
    "resolvedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "actorUserId" UUID,
    "actorAdminId" UUID,
    "action" VARCHAR(120) NOT NULL,
    "entityType" VARCHAR(80) NOT NULL,
    "entityId" VARCHAR(120),
    "beforeState" JSONB,
    "afterState" JSONB,
    "ipAddress" VARCHAR(64),
    "reason" VARCHAR(500),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformConfig" (
    "key" VARCHAR(80) NOT NULL,
    "value" JSONB NOT NULL,
    "description" VARCHAR(300),
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "PlatformConfig_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_googleId_key" ON "User"("googleId");

-- CreateIndex
CREATE INDEX "User_accountStatus_deletedAt_idx" ON "User"("accountStatus", "deletedAt");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");

-- CreateIndex
CREATE INDEX "UserGoal_userId_isActive_idx" ON "UserGoal"("userId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "UserGoal_userId_effectiveFromWeek_key" ON "UserGoal"("userId", "effectiveFromWeek");

-- CreateIndex
CREATE INDEX "UserMeasurement_userId_recordedAt_idx" ON "UserMeasurement"("userId", "recordedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "Session_refreshTokenHash_key" ON "Session"("refreshTokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_revokedAt_idx" ON "Session"("userId", "revokedAt");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE INDEX "Friend_addresseeId_status_idx" ON "Friend"("addresseeId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Friend_requesterId_addresseeId_key" ON "Friend"("requesterId", "addresseeId");

-- CreateIndex
CREATE UNIQUE INDEX "Squad_slug_key" ON "Squad"("slug");

-- CreateIndex
CREATE INDEX "Squad_ownerId_idx" ON "Squad"("ownerId");

-- CreateIndex
CREATE INDEX "Squad_status_deletedAt_idx" ON "Squad"("status", "deletedAt");

-- CreateIndex
CREATE INDEX "SquadMember_userId_leftAt_idx" ON "SquadMember"("userId", "leftAt");

-- CreateIndex
CREATE UNIQUE INDEX "SquadMember_squadId_userId_key" ON "SquadMember"("squadId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "SquadInvitation_token_key" ON "SquadInvitation"("token");

-- CreateIndex
CREATE INDEX "SquadInvitation_squadId_status_idx" ON "SquadInvitation"("squadId", "status");

-- CreateIndex
CREATE INDEX "Activity_userId_localDate_category_deletedAt_idx" ON "Activity"("userId", "localDate", "category", "deletedAt");

-- CreateIndex
CREATE INDEX "Activity_userId_isoWeekKey_deletedAt_idx" ON "Activity"("userId", "isoWeekKey", "deletedAt");

-- CreateIndex
CREATE INDEX "Activity_userId_utcStartAt_idx" ON "Activity"("userId", "utcStartAt");

-- CreateIndex
CREATE INDEX "Activity_verificationStatus_riskScore_idx" ON "Activity"("verificationStatus", "riskScore" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "Activity_userId_contentFingerprint_key" ON "Activity"("userId", "contentFingerprint");

-- CreateIndex
CREATE INDEX "ActivityExercise_activityId_orderIndex_idx" ON "ActivityExercise"("activityId", "orderIndex");

-- CreateIndex
CREATE INDEX "ActivityExercise_exerciseCode_idx" ON "ActivityExercise"("exerciseCode");

-- CreateIndex
CREATE INDEX "ExerciseSet_activityExerciseId_setNumber_idx" ON "ExerciseSet"("activityExerciseId", "setNumber");

-- CreateIndex
CREATE INDEX "ActivityImport_userId_fileSha256_idx" ON "ActivityImport"("userId", "fileSha256");

-- CreateIndex
CREATE INDEX "ActivityImport_userId_status_idx" ON "ActivityImport"("userId", "status");

-- CreateIndex
CREATE INDEX "ActivitySource_activityId_idx" ON "ActivitySource"("activityId");

-- CreateIndex
CREATE UNIQUE INDEX "ActivitySource_provider_externalActivityId_key" ON "ActivitySource"("provider", "externalActivityId");

-- CreateIndex
CREATE INDEX "ActivityDeduplication_userId_resolution_idx" ON "ActivityDeduplication"("userId", "resolution");

-- CreateIndex
CREATE INDEX "ActivityReaction_activityId_idx" ON "ActivityReaction"("activityId");

-- CreateIndex
CREATE UNIQUE INDEX "ActivityReaction_activityId_userId_reactionType_key" ON "ActivityReaction"("activityId", "userId", "reactionType");

-- CreateIndex
CREATE INDEX "ActivityComment_activityId_deletedAt_createdAt_idx" ON "ActivityComment"("activityId", "deletedAt", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ScoringRule_code_key" ON "ScoringRule"("code");

-- CreateIndex
CREATE INDEX "ScoringRuleVersion_effectiveFrom_idx" ON "ScoringRuleVersion"("effectiveFrom" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "ScoringRuleVersion_scoringRuleId_versionNumber_key" ON "ScoringRuleVersion"("scoringRuleId", "versionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "XPTransaction_idempotencyKey_key" ON "XPTransaction"("idempotencyKey");

-- CreateIndex
CREATE INDEX "XPTransaction_userId_localDate_idx" ON "XPTransaction"("userId", "localDate");

-- CreateIndex
CREATE INDEX "XPTransaction_userId_isoWeekKey_idx" ON "XPTransaction"("userId", "isoWeekKey");

-- CreateIndex
CREATE INDEX "XPTransaction_userId_createdAt_idx" ON "XPTransaction"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Leaderboard_boardType_scope_squadId_periodType_idx" ON "Leaderboard"("boardType", "scope", "squadId", "periodType");

-- CreateIndex
CREATE INDEX "LeaderboardEntry_leaderboardId_periodKey_rank_idx" ON "LeaderboardEntry"("leaderboardId", "periodKey", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "LeaderboardEntry_leaderboardId_periodKey_userId_key" ON "LeaderboardEntry"("leaderboardId", "periodKey", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "LeaderboardSnapshot_leaderboardId_periodKey_key" ON "LeaderboardSnapshot"("leaderboardId", "periodKey");

-- CreateIndex
CREATE INDEX "PersonalBaseline_userId_category_exerciseCode_computedAt_idx" ON "PersonalBaseline"("userId", "category", "exerciseCode", "computedAt" DESC);

-- CreateIndex
CREATE INDEX "Challenge_squadId_status_idx" ON "Challenge"("squadId", "status");

-- CreateIndex
CREATE INDEX "Challenge_startDate_endDate_idx" ON "Challenge"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "ChallengeParticipant_challengeId_currentProgress_idx" ON "ChallengeParticipant"("challengeId", "currentProgress" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeParticipant_challengeId_userId_key" ON "ChallengeParticipant"("challengeId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Achievement_code_key" ON "Achievement"("code");

-- CreateIndex
CREATE INDEX "UserAchievement_userId_unlockedAt_idx" ON "UserAchievement"("userId", "unlockedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "UserAchievement_userId_achievementId_key" ON "UserAchievement"("userId", "achievementId");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_createdAt_idx" ON "Notification"("userId", "readAt", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "IntegrationAccount_userId_provider_key" ON "IntegrationAccount"("userId", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "IntegrationAccount_provider_externalAthleteId_key" ON "IntegrationAccount"("provider", "externalAthleteId");

-- CreateIndex
CREATE UNIQUE INDEX "WebhookEvent_externalEventId_key" ON "WebhookEvent"("externalEventId");

-- CreateIndex
CREATE INDEX "WebhookEvent_provider_processingStatus_receivedAt_idx" ON "WebhookEvent"("provider", "processingStatus", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_userId_key" ON "AdminUser"("userId");

-- CreateIndex
CREATE INDEX "Report_status_createdAt_idx" ON "Report"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Report_targetType_targetId_idx" ON "Report"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGoal" ADD CONSTRAINT "UserGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserMeasurement" ADD CONSTRAINT "UserMeasurement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friend" ADD CONSTRAINT "Friend_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friend" ADD CONSTRAINT "Friend_addresseeId_fkey" FOREIGN KEY ("addresseeId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Squad" ADD CONSTRAINT "Squad_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadMember" ADD CONSTRAINT "SquadMember_squadId_fkey" FOREIGN KEY ("squadId") REFERENCES "Squad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadMember" ADD CONSTRAINT "SquadMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadInvitation" ADD CONSTRAINT "SquadInvitation_squadId_fkey" FOREIGN KEY ("squadId") REFERENCES "Squad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadInvitation" ADD CONSTRAINT "SquadInvitation_invitedByUserId_fkey" FOREIGN KEY ("invitedByUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityMetric" ADD CONSTRAINT "ActivityMetric_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityExercise" ADD CONSTRAINT "ActivityExercise_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExerciseSet" ADD CONSTRAINT "ExerciseSet_activityExerciseId_fkey" FOREIGN KEY ("activityExerciseId") REFERENCES "ActivityExercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityImport" ADD CONSTRAINT "ActivityImport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivitySource" ADD CONSTRAINT "ActivitySource_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivitySource" ADD CONSTRAINT "ActivitySource_importId_fkey" FOREIGN KEY ("importId") REFERENCES "ActivityImport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityDeduplication" ADD CONSTRAINT "ActivityDeduplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityDeduplication" ADD CONSTRAINT "ActivityDeduplication_canonicalActivityId_fkey" FOREIGN KEY ("canonicalActivityId") REFERENCES "Activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityReaction" ADD CONSTRAINT "ActivityReaction_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityReaction" ADD CONSTRAINT "ActivityReaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityComment" ADD CONSTRAINT "ActivityComment_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityComment" ADD CONSTRAINT "ActivityComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoringRuleVersion" ADD CONSTRAINT "ScoringRuleVersion_scoringRuleId_fkey" FOREIGN KEY ("scoringRuleId") REFERENCES "ScoringRule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoringRuleVersion" ADD CONSTRAINT "ScoringRuleVersion_createdByAdminId_fkey" FOREIGN KEY ("createdByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "XPTransaction" ADD CONSTRAINT "XPTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "XPTransaction" ADD CONSTRAINT "XPTransaction_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "XPTransaction" ADD CONSTRAINT "XPTransaction_scoringRuleVersionId_fkey" FOREIGN KEY ("scoringRuleVersionId") REFERENCES "ScoringRuleVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Leaderboard" ADD CONSTRAINT "Leaderboard_squadId_fkey" FOREIGN KEY ("squadId") REFERENCES "Squad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderboardEntry" ADD CONSTRAINT "LeaderboardEntry_leaderboardId_fkey" FOREIGN KEY ("leaderboardId") REFERENCES "Leaderboard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderboardEntry" ADD CONSTRAINT "LeaderboardEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderboardSnapshot" ADD CONSTRAINT "LeaderboardSnapshot_leaderboardId_fkey" FOREIGN KEY ("leaderboardId") REFERENCES "Leaderboard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderboardSnapshot" ADD CONSTRAINT "LeaderboardSnapshot_scoringRuleVersionId_fkey" FOREIGN KEY ("scoringRuleVersionId") REFERENCES "ScoringRuleVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalBaseline" ADD CONSTRAINT "PersonalBaseline_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_squadId_fkey" FOREIGN KEY ("squadId") REFERENCES "Squad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeParticipant" ADD CONSTRAINT "ChallengeParticipant_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "Challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeParticipant" ADD CONSTRAINT "ChallengeParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserAchievement" ADD CONSTRAINT "UserAchievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserAchievement" ADD CONSTRAINT "UserAchievement_achievementId_fkey" FOREIGN KEY ("achievementId") REFERENCES "Achievement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntegrationAccount" ADD CONSTRAINT "IntegrationAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WebhookEvent" ADD CONSTRAINT "WebhookEvent_integrationAccountId_fkey" FOREIGN KEY ("integrationAccountId") REFERENCES "IntegrationAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminUser" ADD CONSTRAINT "AdminUser_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_resolvedByAdminId_fkey" FOREIGN KEY ("resolvedByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorAdminId_fkey" FOREIGN KEY ("actorAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
