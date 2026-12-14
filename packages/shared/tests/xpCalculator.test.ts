import { describe, expect, it } from "vitest";
import {
  DEFAULT_SCORING_RULES_V1,
  evaluateDailyActivityBucket,
  evaluateWeeklyConsistencyBonus
} from "../src/index.js";

describe("Versioned XP Calculator Engine", () => {
  it("hits exact Section 8 Running anchor milestones and prevents session splitting", () => {
    // Two split 2.5km runs on the same day = 5.0km cumulative = 40 XP (not 2 * 22 = 44 XP)
    const splitDay = evaluateDailyActivityBucket([
      { category: "RUNNING", localDate: "2026-12-14", durationSeconds: 900, distanceMeters: 2500 },
      { category: "RUNNING", localDate: "2026-12-14", durationSeconds: 900, distanceMeters: 2500 }
    ]);
    expect(splitDay.awardedDailyXp).toBe(40);
    expect(splitDay.isQualifyingActiveDay).toBe(true);
  });

  it("enforces Gym minimum 3 distinct exercises and 6 non-warmup working sets + 45 XP cap", () => {
    const invalidGym = evaluateDailyActivityBucket([
      {
        category: "GYM_WEIGHT_TRAINING",
        localDate: "2026-12-14",
        durationSeconds: 2400,
        exercises: [
          {
            exerciseCode: "bench",
            exerciseName: "Bench Press",
            sets: [
              { isWarmup: true, reps: 10, weightKg: 40 },
              { isWarmup: false, reps: 8, weightKg: 60 },
              { isWarmup: false, reps: 8, weightKg: 60 }
            ]
          }
        ]
      }
    ]);
    expect(invalidGym.awardedDailyXp).toBe(0);

    const maxGym = evaluateDailyActivityBucket([
      {
        category: "GYM_WEIGHT_TRAINING",
        localDate: "2026-12-14",
        durationSeconds: 3600,
        hasVerifiedPersonalBest: true,
        exercises: [
          {
            exerciseCode: "squat",
            exerciseName: "Barbell Squat",
            sets: [
              { isWarmup: true, reps: 10, weightKg: 40 },
              { isWarmup: false, reps: 8, weightKg: 80 },
              { isWarmup: false, reps: 8, weightKg: 85 },
              { isWarmup: false, reps: 6, weightKg: 90 },
              { isWarmup: false, reps: 6, weightKg: 90 }
            ]
          },
          {
            exerciseCode: "rdl",
            exerciseName: "Romanian Deadlift",
            sets: [
              { isWarmup: false, reps: 10, weightKg: 70 },
              { isWarmup: false, reps: 10, weightKg: 70 },
              { isWarmup: false, reps: 10, weightKg: 70 }
            ]
          },
          {
            exerciseCode: "lunge",
            exerciseName: "Walking Lunges",
            sets: [
              { isWarmup: false, reps: 12, weightKg: 20 },
              { isWarmup: false, reps: 12, weightKg: 20 },
              { isWarmup: false, reps: 12, weightKg: 20 }
            ]
          }
        ]
      }
    ]);
    // 3 exercises, 10 working sets (warmup excluded) + PB = 20 + 20 + 5 = 45 XP
    expect(maxGym.awardedDailyXp).toBe(45);
  });

  it("prevents HIIT duration session splitting and enforces 100 XP daily cap across sports", () => {
    const day = evaluateDailyActivityBucket([
      { category: "HIIT", localDate: "2026-12-14", durationSeconds: 1200 },
      { category: "HIIT", localDate: "2026-12-14", durationSeconds: 1200 }, // 2nd HIIT same day capped at 30
      { category: "RUNNING", localDate: "2026-12-14", durationSeconds: 3600, distanceMeters: 12000 }, // >70 XP
      { category: "YOGA_MOBILITY", localDate: "2026-12-14", durationSeconds: 1800 } // 20 XP
    ]);
    expect(day.perCategoryXp.HIIT).toBe(30);
    expect(day.dailyCapApplied).toBe(true);
    expect(day.awardedDailyXp).toBe(DEFAULT_SCORING_RULES_V1.dailyXpCap);
  });

  it("evaluates weekly consistency bonuses in HIGHEST_TIER mode", () => {
    expect(evaluateWeeklyConsistencyBonus(2)).toBe(0);
    expect(evaluateWeeklyConsistencyBonus(3)).toBe(10);
    expect(evaluateWeeklyConsistencyBonus(5)).toBe(20);
    expect(evaluateWeeklyConsistencyBonus(7)).toBe(35);
  });
});
