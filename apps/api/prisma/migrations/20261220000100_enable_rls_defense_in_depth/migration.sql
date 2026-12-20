-- Supabase & Postgres Security Best Practice:
-- Enable Row Level Security (RLS) across all 38 domain tables as defense in depth
-- so PostgREST / Data API roles (anon, authenticated) have zero direct table access
-- while the backend Express/Prisma service accesses data through server-governed RBAC & auth.

-- Missing Foreign-Key Indexes (Postgres & Supabase Performance Advisor Best Practice)
CREATE INDEX IF NOT EXISTS "SquadMember_squadId_idx" ON "SquadMember"("squadId");
CREATE INDEX IF NOT EXISTS "SquadInvitation_invitedByUserId_idx" ON "SquadInvitation"("invitedByUserId");
CREATE INDEX IF NOT EXISTS "ActivitySource_importId_idx" ON "ActivitySource"("importId");
CREATE INDEX IF NOT EXISTS "ActivityDeduplication_canonicalActivityId_idx" ON "ActivityDeduplication"("canonicalActivityId");
CREATE INDEX IF NOT EXISTS "ActivityReaction_userId_idx" ON "ActivityReaction"("userId");
CREATE INDEX IF NOT EXISTS "ActivityComment_userId_idx" ON "ActivityComment"("userId");
CREATE INDEX IF NOT EXISTS "ScoringRuleVersion_createdByAdminId_idx" ON "ScoringRuleVersion"("createdByAdminId");
CREATE INDEX IF NOT EXISTS "XPTransaction_activityId_idx" ON "XPTransaction"("activityId");
CREATE INDEX IF NOT EXISTS "XPTransaction_scoringRuleVersionId_idx" ON "XPTransaction"("scoringRuleVersionId");
CREATE INDEX IF NOT EXISTS "Leaderboard_squadId_idx" ON "Leaderboard"("squadId");
CREATE INDEX IF NOT EXISTS "LeaderboardEntry_userId_idx" ON "LeaderboardEntry"("userId");
CREATE INDEX IF NOT EXISTS "LeaderboardSnapshot_scoringRuleVersionId_idx" ON "LeaderboardSnapshot"("scoringRuleVersionId");
CREATE INDEX IF NOT EXISTS "Challenge_creatorId_idx" ON "Challenge"("creatorId");
CREATE INDEX IF NOT EXISTS "ChallengeParticipant_userId_idx" ON "ChallengeParticipant"("userId");
CREATE INDEX IF NOT EXISTS "UserAchievement_achievementId_idx" ON "UserAchievement"("achievementId");
CREATE INDEX IF NOT EXISTS "WebhookEvent_integrationAccountId_idx" ON "WebhookEvent"("integrationAccountId");
CREATE INDEX IF NOT EXISTS "Report_reporterId_idx" ON "Report"("reporterId");
CREATE INDEX IF NOT EXISTS "Report_resolvedByAdminId_idx" ON "Report"("resolvedByAdminId");
CREATE INDEX IF NOT EXISTS "AuditLog_actorUserId_idx" ON "AuditLog"("actorUserId");
CREATE INDEX IF NOT EXISTS "AuditLog_actorAdminId_idx" ON "AuditLog"("actorAdminId");

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserGoal" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserMeasurement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserPreference" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Friend" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Squad" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SquadMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SquadInvitation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Activity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActivityMetric" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActivityExercise" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ExerciseSet" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActivityImport" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActivitySource" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActivityDeduplication" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActivityReaction" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActivityComment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ScoringRule" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ScoringRuleVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "XPTransaction" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Leaderboard" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LeaderboardEntry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LeaderboardSnapshot" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PersonalBaseline" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Challenge" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ChallengeParticipant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Achievement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserAchievement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Notification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NotificationPreference" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "IntegrationAccount" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WebhookEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdminUser" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Report" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PlatformConfig" ENABLE ROW LEVEL SECURITY;
