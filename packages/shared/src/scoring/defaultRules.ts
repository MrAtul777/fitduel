import { z } from "zod";

export const DistanceBracketSchema = z.object({
  minMeters: z.number().nonnegative(),
  maxMetersExclusive: z.number().positive().nullable(),
  xp: z.number().nonnegative()
});

export const DistanceScoringRuleSchema = z.object({
  unit: z.enum(["km", "m"]),
  aggregateDailyByCategory: z.boolean().default(true),
  brackets: z.array(DistanceBracketSchema).min(1)
});

export const GymSetBonusBracketSchema = z.object({
  minWorkingSets: z.number().int().positive(),
  maxWorkingSetsInclusive: z.number().int().positive().nullable(),
  bonusXp: z.number().int().nonnegative()
});

export const GymScoringRuleSchema = z.object({
  minDistinctExercises: z.number().int().positive(),
  minWorkingSets: z.number().int().positive(),
  excludeWarmupSets: z.boolean(),
  baseQualifyingXp: z.number().int().nonnegative(),
  workingSetBonuses: z.array(GymSetBonusBracketSchema),
  verifiedPersonalBestBonusXp: z.number().int().nonnegative(),
  minPriorSessionsForPb: z.number().int().nonnegative(),
  maxSessionXp: z.number().int().positive(),
  aggregateDailySets: z.boolean()
});

export const HomeWorkoutScoringRuleSchema = z.object({
  minDurationMinutes: z.number().positive(),
  minExercisesOrRounds: z.number().int().positive(),
  standardXp: z.number().int().positive(),
  highEffortDurationMinutes: z.number().positive(),
  highEffortExercisesOrRounds: z.number().int().positive(),
  highEffortXp: z.number().int().positive(),
  maxDailyCategoryXp: z.number().int().positive()
});

export const DurationThresholdRuleSchema = z.object({
  minDurationMinutes: z.number().positive(),
  rewardXp: z.number().int().positive(),
  extendedDurationMinutes: z.number().positive().nullable(),
  extendedBonusXp: z.number().int().nonnegative(),
  enableExtendedBonus: z.boolean(),
  maxDailyCategoryXp: z.number().int().positive()
});

export const WeeklyConsistencyBonusTierSchema = z.object({
  activeDaysRequired: z.number().int().min(1).max(7),
  bonusXp: z.number().int().positive()
});

export const LevelProgressionConfigSchema = z.object({
  baseLevelXp: z.number().int().positive(),
  growthExponent: z.number().min(1).max(2.5)
});

export const ScoringRulesConfigSchema = z.object({
  schemaVersion: z.literal(1),
  dailyXpCap: z.number().int().min(50).max(500),
  minActiveDayXp: z.number().int().min(1).max(100),
  distanceScalingMode: z.enum(["STEP_BRACKET", "PIECEWISE_LINEAR"]),
  weeklyBonusMode: z.enum(["HIGHEST_TIER", "CUMULATIVE"]),
  countWeeklyBonusAgainstDailyCap: z.boolean(),
  improvementRules: z.object({
    minAccountDays: z.number().int().min(7),
    minQualifyingWorkouts: z.number().int().min(3),
    rollingWindowDays: z.number().int().min(14),
    baselineFloorWeeklyXp: z.number().positive(),
    weeklyImprovementCapPct: z.number().positive(),
    rollingImprovementCapPct: z.number().positive()
  }),
  weeklyConsistencyBonuses: z.array(WeeklyConsistencyBonusTierSchema),
  levelProgression: LevelProgressionConfigSchema,
  categories: z.object({
    RUNNING: DistanceScoringRuleSchema,
    WALKING: DistanceScoringRuleSchema,
    CYCLING: DistanceScoringRuleSchema,
    SWIMMING: DistanceScoringRuleSchema,
    HIKING: DistanceScoringRuleSchema,
    GYM_WEIGHT_TRAINING: GymScoringRuleSchema,
    HOME_WORKOUT: HomeWorkoutScoringRuleSchema,
    YOGA_MOBILITY: DurationThresholdRuleSchema,
    HIIT: DurationThresholdRuleSchema,
    SPORTS: DurationThresholdRuleSchema,
    OTHER: DurationThresholdRuleSchema
  })
});

export type ScoringRulesConfig = z.infer<typeof ScoringRulesConfigSchema>;

/**
 * DEFAULT_SCORING_RULES_V1
 * Encodes Section 8 XP tables verbatim without silent modification, while making
 * scaling, caps, and fairness protections database-configurable and versioned.
 */
export const DEFAULT_SCORING_RULES_V1: ScoringRulesConfig = {
  schemaVersion: 1,
  dailyXpCap: 100,
  minActiveDayXp: 10,
  distanceScalingMode: "PIECEWISE_LINEAR",
  weeklyBonusMode: "HIGHEST_TIER",
  countWeeklyBonusAgainstDailyCap: false,
  improvementRules: {
    minAccountDays: 14,
    minQualifyingWorkouts: 6,
    rollingWindowDays: 30,
    baselineFloorWeeklyXp: 45,
    weeklyImprovementCapPct: 50,
    rollingImprovementCapPct: 150
  },
  weeklyConsistencyBonuses: [
    { activeDaysRequired: 3, bonusXp: 10 },
    { activeDaysRequired: 5, bonusXp: 20 },
    { activeDaysRequired: 7, bonusXp: 35 }
  ],
  levelProgression: {
    baseLevelXp: 100,
    growthExponent: 1.35
  },
  categories: {
    RUNNING: {
      unit: "km",
      aggregateDailyByCategory: true,
      brackets: [
        { minMeters: 0, maxMetersExclusive: 1000, xp: 0 },
        { minMeters: 1000, maxMetersExclusive: 3000, xp: 15 },
        { minMeters: 3000, maxMetersExclusive: 5000, xp: 25 },
        { minMeters: 5000, maxMetersExclusive: 7500, xp: 40 },
        { minMeters: 7500, maxMetersExclusive: 10000, xp: 55 },
        { minMeters: 10000, maxMetersExclusive: 15000, xp: 70 },
        { minMeters: 15000, maxMetersExclusive: 20000, xp: 85 },
        { minMeters: 20000, maxMetersExclusive: null, xp: 100 }
      ]
    },
    WALKING: {
      unit: "km",
      aggregateDailyByCategory: true,
      brackets: [
        { minMeters: 0, maxMetersExclusive: 1000, xp: 0 },
        { minMeters: 1000, maxMetersExclusive: 3000, xp: 10 },
        { minMeters: 3000, maxMetersExclusive: 5000, xp: 15 },
        { minMeters: 5000, maxMetersExclusive: 7500, xp: 25 },
        { minMeters: 7500, maxMetersExclusive: 10000, xp: 35 },
        { minMeters: 10000, maxMetersExclusive: 15000, xp: 45 },
        { minMeters: 15000, maxMetersExclusive: 20000, xp: 60 },
        { minMeters: 20000, maxMetersExclusive: null, xp: 75 }
      ]
    },
    CYCLING: {
      unit: "km",
      aggregateDailyByCategory: true,
      brackets: [
        { minMeters: 0, maxMetersExclusive: 3000, xp: 0 },
        { minMeters: 3000, maxMetersExclusive: 5000, xp: 10 },
        { minMeters: 5000, maxMetersExclusive: 10000, xp: 20 },
        { minMeters: 10000, maxMetersExclusive: 20000, xp: 35 },
        { minMeters: 20000, maxMetersExclusive: 30000, xp: 45 },
        { minMeters: 30000, maxMetersExclusive: 40000, xp: 60 },
        { minMeters: 40000, maxMetersExclusive: 50000, xp: 70 },
        { minMeters: 50000, maxMetersExclusive: null, xp: 85 }
      ]
    },
    SWIMMING: {
      unit: "m",
      aggregateDailyByCategory: true,
      brackets: [
        { minMeters: 0, maxMetersExclusive: 250, xp: 0 },
        { minMeters: 250, maxMetersExclusive: 500, xp: 15 },
        { minMeters: 500, maxMetersExclusive: 1000, xp: 25 },
        { minMeters: 1000, maxMetersExclusive: 1500, xp: 45 },
        { minMeters: 1500, maxMetersExclusive: null, xp: 60 }
      ]
    },
    HIKING: {
      unit: "km",
      aggregateDailyByCategory: true,
      brackets: [
        { minMeters: 0, maxMetersExclusive: 3000, xp: 0 },
        { minMeters: 3000, maxMetersExclusive: 5000, xp: 20 },
        { minMeters: 5000, maxMetersExclusive: 10000, xp: 30 },
        { minMeters: 10000, maxMetersExclusive: null, xp: 55 }
      ]
    },
    GYM_WEIGHT_TRAINING: {
      minDistinctExercises: 3,
      minWorkingSets: 6,
      excludeWarmupSets: true,
      baseQualifyingXp: 20,
      workingSetBonuses: [
        { minWorkingSets: 6, maxWorkingSetsInclusive: 7, bonusXp: 12 },
        { minWorkingSets: 8, maxWorkingSetsInclusive: 9, bonusXp: 16 },
        { minWorkingSets: 10, maxWorkingSetsInclusive: null, bonusXp: 20 }
      ],
      verifiedPersonalBestBonusXp: 5,
      minPriorSessionsForPb: 3,
      maxSessionXp: 45,
      aggregateDailySets: true
    },
    HOME_WORKOUT: {
      minDurationMinutes: 20,
      minExercisesOrRounds: 3,
      standardXp: 25,
      highEffortDurationMinutes: 35,
      highEffortExercisesOrRounds: 5,
      highEffortXp: 30,
      maxDailyCategoryXp: 30
    },
    YOGA_MOBILITY: {
      minDurationMinutes: 25,
      rewardXp: 20,
      extendedDurationMinutes: 50,
      extendedBonusXp: 5,
      enableExtendedBonus: false,
      maxDailyCategoryXp: 20
    },
    HIIT: {
      minDurationMinutes: 20,
      rewardXp: 30,
      extendedDurationMinutes: null,
      extendedBonusXp: 0,
      enableExtendedBonus: false,
      maxDailyCategoryXp: 30
    },
    SPORTS: {
      minDurationMinutes: 30,
      rewardXp: 25,
      extendedDurationMinutes: 60,
      extendedBonusXp: 10,
      enableExtendedBonus: false,
      maxDailyCategoryXp: 25
    },
    OTHER: {
      minDurationMinutes: 30,
      rewardXp: 20,
      extendedDurationMinutes: null,
      extendedBonusXp: 0,
      enableExtendedBonus: false,
      maxDailyCategoryXp: 20
    }
  }
};
