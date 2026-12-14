import { PrismaClient } from "@prisma/client";
import { DEFAULT_SCORING_RULES_V1 } from "@fitduel/shared";

const prisma = new PrismaClient();

const INITIAL_ACHIEVEMENTS = [
  {
    code: "FIRST_WORKOUT",
    category: "CONSISTENCY" as const,
    name: "First Workout",
    description: "Log your very first qualifying workout.",
    iconKey: "flame",
    xpReward: 10,
    criteriaConfig: { type: "TOTAL_WORKOUTS", threshold: 1 }
  },
  {
    code: "THREE_ACTIVE_DAYS",
    category: "CONSISTENCY" as const,
    name: "Three Active Days",
    description: "Complete 3 active days in a single Monday–Sunday week.",
    iconKey: "calendar-check",
    xpReward: 0,
    criteriaConfig: { type: "WEEKLY_ACTIVE_DAYS", threshold: 3 }
  },
  {
    code: "FOUR_WEEK_CONSISTENCY",
    category: "CONSISTENCY" as const,
    name: "Four-Week Consistency",
    description: "Achieve your personal weekly activity target 4 weeks in a row.",
    iconKey: "shield-check",
    xpReward: 25,
    criteriaConfig: { type: "TARGET_STREAK_WEEKS", threshold: 4 }
  },
  {
    code: "FIRST_PERSONAL_BEST",
    category: "IMPROVEMENT" as const,
    name: "First Personal Best",
    description: "Record your first verified personal best against your baseline.",
    iconKey: "trending-up",
    xpReward: 10,
    criteriaConfig: { type: "PERSONAL_BEST_COUNT", threshold: 1 }
  },
  {
    code: "STRONGER_THAN_LAST_MONTH",
    category: "IMPROVEMENT" as const,
    name: "Stronger Than Last Month",
    description: "Improve your rolling 30-day activity baseline by 10% or more.",
    iconKey: "sparkles",
    xpReward: 20,
    criteriaConfig: { type: "IMPROVEMENT_PCT", threshold: 10 }
  },
  {
    code: "FIRST_SQUAD",
    category: "SOCIAL" as const,
    name: "First Squad",
    description: "Create or join your first accountability squad.",
    iconKey: "users",
    xpReward: 10,
    criteriaConfig: { type: "SQUADS_JOINED", threshold: 1 }
  },
  {
    code: "FIRST_5K",
    category: "ACTIVITY" as const,
    name: "First 5K",
    description: "Complete a 5 km or longer running or walking session.",
    iconKey: "footprints",
    xpReward: 15,
    criteriaConfig: { type: "SINGLE_ACTIVITY_DISTANCE_M", categories: ["RUNNING", "WALKING"], threshold: 5000 }
  },
  {
    code: "FIRST_100_GYM_SETS",
    category: "ACTIVITY" as const,
    name: "First 100 Gym Sets",
    description: "Complete 100 valid working sets across gym workouts.",
    iconKey: "dumbbell",
    xpReward: 20,
    criteriaConfig: { type: "CUMULATIVE_GYM_WORKING_SETS", threshold: 100 }
  }
];

async function main() {
  const rule = await prisma.scoringRule.upsert({
    where: { code: "GLOBAL_XP_RULES" },
    update: {},
    create: {
      code: "GLOBAL_XP_RULES",
      name: "FitDuel Unified XP Scoring Rules",
      description: "Versioned multi-activity consistency and effort scoring configuration"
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
      changeReason: "Initial specification v1 scoring rules"
    }
  });

  await prisma.scoringRule.update({
    where: { id: rule.id },
    data: { activeVersionId: v1.id }
  });

  for (const badge of INITIAL_ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { code: badge.code },
      update: {
        name: badge.name,
        description: badge.description,
        criteriaConfig: badge.criteriaConfig
      },
      create: badge
    });
  }

  console.log("Seeded GLOBAL_XP_RULES v1 and initial Achievement catalog.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
