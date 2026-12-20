import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_SCORING_RULES_V1 } from "@fitduel/shared";
import { env } from "../src/config/env.js";

const prisma = new PrismaClient();

const DEFAULT_ACHIEVEMENTS = [
  {
    code: "FIRST_WORKOUT",
    category: "CONSISTENCY" as const,
    name: "First Workout",
    description: "Logged your first qualifying physical activity on FitDuel.",
    iconKey: "sparkles",
    criteriaConfig: { minActivities: 1 },
    xpReward: 15
  },
  {
    code: "THREE_ACTIVE_DAYS",
    category: "CONSISTENCY" as const,
    name: "Three Active Days",
    description: "Completed 3 qualifying active days in a single Monday–Sunday week.",
    iconKey: "calendar-check",
    criteriaConfig: { minWeeklyActiveDays: 3 },
    xpReward: 20
  },
  {
    code: "FOUR_WEEK_CONSISTENCY",
    category: "CONSISTENCY" as const,
    name: "4-Week Consistency",
    description: "Hit 100% of your personal weekly active-day target for 4 consecutive weeks.",
    iconKey: "flame",
    criteriaConfig: { consecutiveTargetWeeks: 4 },
    xpReward: 75
  },
  {
    code: "FIRST_PB",
    category: "IMPROVEMENT" as const,
    name: "First Personal Best",
    description: "Verified an Epley 1RM or pace personal best against ≥3 baseline workouts.",
    iconKey: "trending-up",
    criteriaConfig: { minVerifiedPb: 1 },
    xpReward: 25
  },
  {
    code: "FIRST_SQUAD",
    category: "SOCIAL" as const,
    name: "First Squad",
    description: "Joined or created a friend accountability squad.",
    iconKey: "users",
    criteriaConfig: { minSquads: 1 },
    xpReward: 15
  }
];

async function main() {
  console.log("[FitDuel Seed] Seeding PostgreSQL database...");

  // 1. Bootstrap Super Admin User + AdminUser
  const passwordHash = await bcrypt.hash(env.INITIAL_ADMIN_PASSWORD, env.BCRYPT_SALT_ROUNDS);
  const adminAccount = await prisma.user.upsert({
    where: { email: env.INITIAL_ADMIN_EMAIL.toLowerCase() },
    update: {},
    create: {
      email: env.INITIAL_ADMIN_EMAIL.toLowerCase(),
      username: "fitduel_superadmin",
      passwordHash,
      emailVerifiedAt: new Date(),
      onboardingStep: 5,
      onboardingCompletedAt: new Date()
    }
  });

  const adminUser = await prisma.adminUser.upsert({
    where: { userId: adminAccount.id },
    update: { role: "SUPER_ADMIN", isActive: true },
    create: {
      userId: adminAccount.id,
      role: "SUPER_ADMIN",
      permissions: ["*"],
      isActive: true
    }
  });

  // 2. Bootstrap Canonical ScoringRule & ScoringRuleVersion v1
  const rule = await prisma.scoringRule.upsert({
    where: { code: "DEFAULT_UNIFIED_XP" },
    update: {},
    create: {
      code: "DEFAULT_UNIFIED_XP",
      name: "FitDuel Unified Fairness & Consistency Scoring Engine",
      description: "Server-governed multi-activity XP rules with 100 XP daily cap and anti-splitting aggregation."
    }
  });

  const v1 = await prisma.scoringRuleVersion.upsert({
    where: {
      scoringRuleId_versionNumber: {
        scoringRuleId: rule.id,
        versionNumber: 1
      }
    },
    update: {},
    create: {
      scoringRuleId: rule.id,
      versionNumber: 1,
      dailyXpCap: DEFAULT_SCORING_RULES_V1.dailyXpCap,
      minActiveDayXp: DEFAULT_SCORING_RULES_V1.minActiveDayXp,
      distanceScalingMode: DEFAULT_SCORING_RULES_V1.distanceScalingMode,
      weeklyBonusMode: DEFAULT_SCORING_RULES_V1.weeklyBonusMode,
      rulesConfig: DEFAULT_SCORING_RULES_V1 as object,
      changeReason: "Initial production ScoringRuleVersion v1 seed",
      createdByAdminId: adminUser.id
    }
  });

  await prisma.scoringRule.update({
    where: { id: rule.id },
    data: { activeVersionId: v1.id }
  });

  // 3. Seed Achievements
  for (const ach of DEFAULT_ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { code: ach.code },
      update: {
        name: ach.name,
        description: ach.description,
        xpReward: ach.xpReward
      },
      create: ach
    });
  }

  // 4. Seed PlatformConfig defaults
  await prisma.platformConfig.upsert({
    where: { key: "platform.settings" },
    update: {},
    create: {
      key: "platform.settings",
      value: {
        maintenanceMode: false,
        allowPublicRegistration: true,
        announcementBanner: "",
        suspiciousActivityHoldThreshold: env.SUSPICIOUS_ACTIVITY_HOLD_THRESHOLD
      },
      description: "Global runtime governance and operational toggles"
    }
  });

  console.log(`[FitDuel Seed] Seeded SUPER_ADMIN (${adminAccount.email}) and ScoringRuleVersion v1.`);
}

main()
  .catch((err) => {
    console.error("[FitDuel Seed] Failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
