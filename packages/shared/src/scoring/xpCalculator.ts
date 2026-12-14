import type { ActivityCategory } from "../constants/domain.js";
import {
  DEFAULT_SCORING_RULES_V1,
  type DistanceBracketSchema,
  type ScoringRulesConfig
} from "./defaultRules.js";
import type { z } from "zod";

type DistanceBracket = z.infer<typeof DistanceBracketSchema>;

export interface CalculableSet {
  isWarmup: boolean;
  reps?: number | null;
  weightKg?: number | null;
  durationSeconds?: number | null;
}

export interface CalculableExercise {
  exerciseCode: string;
  exerciseName: string;
  sets: CalculableSet[];
}

export interface CalculableActivity {
  id?: string;
  category: ActivityCategory;
  localDate: string; // YYYY-MM-DD
  durationSeconds: number;
  distanceMeters?: number | null;
  lapsOrRounds?: number | null;
  hasVerifiedPersonalBest?: boolean;
  exercises?: CalculableExercise[];
}

export interface DailyXpEvaluation {
  localDate: string;
  rawUncappedXp: number;
  awardedDailyXp: number;
  dailyCapApplied: boolean;
  isQualifyingActiveDay: boolean;
  perCategoryXp: Partial<Record<ActivityCategory, number>>;
  explanations: string[];
}

function evaluateDistanceXp(
  totalMeters: number,
  brackets: DistanceBracket[],
  mode: "STEP_BRACKET" | "PIECEWISE_LINEAR"
): number {
  if (totalMeters <= 0) return 0;

  let matchedIndex = -1;
  for (let i = 0; i < brackets.length; i++) {
    const b = brackets[i]!;
    const withinLower = totalMeters >= b.minMeters;
    const withinUpper = b.maxMetersExclusive === null || totalMeters < b.maxMetersExclusive;
    if (withinLower && withinUpper) {
      matchedIndex = i;
      break;
    }
  }

  if (matchedIndex === -1) return 0;
  const current = brackets[matchedIndex]!;
  if (current.xp === 0) return 0;

  if (mode === "STEP_BRACKET" || current.maxMetersExclusive === null) {
    return current.xp;
  }

  const next = brackets[matchedIndex + 1];
  if (!next) return current.xp;

  const span = current.maxMetersExclusive - current.minMeters;
  if (span <= 0) return current.xp;

  const progress = Math.min(Math.max((totalMeters - current.minMeters) / span, 0), 1);
  return Math.round(current.xp + progress * (next.xp - current.xp));
}

/**
 * Pure, configurable daily bucket XP evaluator.
 * Aggregates same-day activities by category to prevent session splitting across both
 * cardio distance sports and duration/gym workouts, then applies the configured daily XP cap.
 */
export function evaluateDailyActivityBucket(
  activitiesOnSameLocalDate: CalculableActivity[],
  rules: ScoringRulesConfig = DEFAULT_SCORING_RULES_V1
): DailyXpEvaluation {
  const localDate = activitiesOnSameLocalDate[0]?.localDate ?? new Date().toISOString().slice(0, 10);
  const perCategoryXp: Partial<Record<ActivityCategory, number>> = {};
  const explanations: string[] = [];

  const byCategory = new Map<ActivityCategory, CalculableActivity[]>();
  for (const act of activitiesOnSameLocalDate) {
    const list = byCategory.get(act.category) ?? [];
    list.push(act);
    byCategory.set(act.category, list);
  }

  for (const [category, items] of byCategory.entries()) {
    if (
      category === "RUNNING" ||
      category === "WALKING" ||
      category === "CYCLING" ||
      category === "SWIMMING" ||
      category === "HIKING"
    ) {
      const catRule = rules.categories[category];
      const totalMeters = items.reduce((sum, item) => sum + Math.max(item.distanceMeters ?? 0, 0), 0);
      const xp = evaluateDistanceXp(totalMeters, catRule.brackets, rules.distanceScalingMode);
      perCategoryXp[category] = xp;
      const displayDist =
        catRule.unit === "km" ? `${(totalMeters / 1000).toFixed(2)} km` : `${Math.round(totalMeters)} m`;
      explanations.push(`${category}: ${displayDist} cumulative daily distance → ${xp} XP`);
      continue;
    }

    if (category === "GYM_WEIGHT_TRAINING") {
      const gymRule = rules.categories.GYM_WEIGHT_TRAINING;
      const distinctExerciseCodes = new Set<string>();
      let validWorkingSets = 0;
      let anyPb = false;

      for (const item of items) {
        if (item.hasVerifiedPersonalBest) anyPb = true;
        for (const ex of item.exercises ?? []) {
          const validSetsForEx = ex.sets.filter((s) => {
            if (gymRule.excludeWarmupSets && s.isWarmup) return false;
            return (s.reps ?? 0) >= 1 || (s.durationSeconds ?? 0) >= 20;
          });
          if (validSetsForEx.length > 0) {
            distinctExerciseCodes.add(ex.exerciseCode.trim().toLowerCase() || ex.exerciseName.trim().toLowerCase());
            validWorkingSets += validSetsForEx.length;
          }
        }
      }

      if (
        distinctExerciseCodes.size < gymRule.minDistinctExercises ||
        validWorkingSets < gymRule.minWorkingSets
      ) {
        perCategoryXp[category] = 0;
        explanations.push(
          `GYM: Needs ≥${gymRule.minDistinctExercises} exercises & ≥${gymRule.minWorkingSets} working sets (got ${distinctExerciseCodes.size} exercises, ${validWorkingSets} sets) → 0 XP`
        );
      } else {
        let bonus = 0;
        for (const tier of gymRule.workingSetBonuses) {
          const okMin = validWorkingSets >= tier.minWorkingSets;
          const okMax =
            tier.maxWorkingSetsInclusive === null || validWorkingSets <= tier.maxWorkingSetsInclusive;
          if (okMin && okMax) {
            bonus = tier.bonusXp;
            break;
          }
        }
        const pbBonus = anyPb ? gymRule.verifiedPersonalBestBonusXp : 0;
        const totalGymXp = Math.min(gymRule.baseQualifyingXp + bonus + pbBonus, gymRule.maxSessionXp);
        perCategoryXp[category] = totalGymXp;
        explanations.push(
          `GYM: ${distinctExerciseCodes.size} exercises, ${validWorkingSets} working sets${anyPb ? " + Verified PB" : ""} → ${totalGymXp} XP`
        );
      }
      continue;
    }

    if (category === "HOME_WORKOUT") {
      const homeRule = rules.categories.HOME_WORKOUT;
      const totalMinutes = items.reduce((sum, item) => sum + item.durationSeconds / 60, 0);
      const totalRounds = items.reduce(
        (sum, item) => sum + Math.max(item.lapsOrRounds ?? 0, item.exercises?.length ?? 0),
        0
      );

      if (totalMinutes < homeRule.minDurationMinutes || totalRounds < homeRule.minExercisesOrRounds) {
        perCategoryXp[category] = 0;
        explanations.push(
          `HOME_WORKOUT: Needs ≥${homeRule.minDurationMinutes} min & ≥${homeRule.minExercisesOrRounds} exercises/rounds → 0 XP`
        );
      } else {
        const isHighEffort =
          totalMinutes >= homeRule.highEffortDurationMinutes &&
          totalRounds >= homeRule.highEffortExercisesOrRounds;
        const xp = Math.min(
          isHighEffort ? homeRule.highEffortXp : homeRule.standardXp,
          homeRule.maxDailyCategoryXp
        );
        perCategoryXp[category] = xp;
        explanations.push(`HOME_WORKOUT: ${Math.round(totalMinutes)} min, ${totalRounds} rounds → ${xp} XP`);
      }
      continue;
    }

    // YOGA_MOBILITY, HIIT, SPORTS, OTHER
    const durRule = rules.categories[category];
    const totalMinutes = items.reduce((sum, item) => sum + item.durationSeconds / 60, 0);
    if (totalMinutes < durRule.minDurationMinutes) {
      perCategoryXp[category] = 0;
      explanations.push(`${category}: Needs ≥${durRule.minDurationMinutes} min (got ${Math.round(totalMinutes)} min) → 0 XP`);
    } else {
      const extBonus =
        durRule.enableExtendedBonus &&
        durRule.extendedDurationMinutes !== null &&
        totalMinutes >= durRule.extendedDurationMinutes
          ? durRule.extendedBonusXp
          : 0;
      const xp = Math.min(durRule.rewardXp + extBonus, durRule.maxDailyCategoryXp);
      perCategoryXp[category] = xp;
      explanations.push(`${category}: ${Math.round(totalMinutes)} min → ${xp} XP`);
    }
  }

  const rawUncappedXp = Object.values(perCategoryXp).reduce((sum, val) => sum + (val ?? 0), 0);
  const awardedDailyXp = Math.min(rawUncappedXp, rules.dailyXpCap);

  return {
    localDate,
    rawUncappedXp,
    awardedDailyXp,
    dailyCapApplied: rawUncappedXp > rules.dailyXpCap,
    isQualifyingActiveDay: awardedDailyXp >= rules.minActiveDayXp,
    perCategoryXp,
    explanations
  };
}

export function evaluateWeeklyConsistencyBonus(
  qualifyingActiveDaysInWeek: number,
  rules: ScoringRulesConfig = DEFAULT_SCORING_RULES_V1
): number {
  const unlocked = rules.weeklyConsistencyBonuses.filter(
    (t) => qualifyingActiveDaysInWeek >= t.activeDaysRequired
  );
  if (unlocked.length === 0) return 0;

  if (rules.weeklyBonusMode === "CUMULATIVE") {
    return unlocked.reduce((sum, t) => sum + t.bonusXp, 0);
  }
  return Math.max(...unlocked.map((t) => t.bonusXp));
}

export function computeLevelProgress(
  lifetimeXp: number,
  rules: ScoringRulesConfig = DEFAULT_SCORING_RULES_V1
): {
  level: number;
  currentLevelFloorXp: number;
  nextLevelTargetXp: number;
  xpIntoLevel: number;
  xpNeededForNextLevel: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(lifetimeXp));
  const { baseLevelXp, growthExponent } = rules.levelProgression;

  const thresholdForLevel = (lvl: number) =>
    lvl <= 1 ? 0 : Math.round(baseLevelXp * Math.pow(lvl - 1, growthExponent));

  let level = 1;
  while (level < 200 && safeXp >= thresholdForLevel(level + 1)) {
    level++;
  }

  const currentLevelFloorXp = thresholdForLevel(level);
  const nextLevelTargetXp = thresholdForLevel(level + 1);
  const span = Math.max(nextLevelTargetXp - currentLevelFloorXp, 1);
  const xpIntoLevel = safeXp - currentLevelFloorXp;
  const xpNeededForNextLevel = Math.max(nextLevelTargetXp - safeXp, 0);

  return {
    level,
    currentLevelFloorXp,
    nextLevelTargetXp,
    xpIntoLevel,
    xpNeededForNextLevel,
    progressPct: Math.min(Math.round((xpIntoLevel / span) * 100), 100)
  };
}
