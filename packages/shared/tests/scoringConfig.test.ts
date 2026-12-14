import { describe, expect, it } from "vitest";
import {
  CreateActivityInputSchema,
  DEFAULT_SCORING_RULES_V1,
  ScoringRulesConfigSchema
} from "../src/index.js";

describe("DEFAULT_SCORING_RULES_V1 specification compliance", () => {
  it("validates cleanly against ScoringRulesConfigSchema", () => {
    const parsed = ScoringRulesConfigSchema.safeParse(DEFAULT_SCORING_RULES_V1);
    expect(parsed.success).toBe(true);
  });

  it("preserves exact Section 8 cardio brackets for Running, Walking, and Cycling", () => {
    const running = DEFAULT_SCORING_RULES_V1.categories.RUNNING.brackets;
    expect(running.map((b) => [b.minMeters, b.xp])).toEqual([
      [0, 0],
      [1000, 15],
      [3000, 25],
      [5000, 40],
      [7500, 55],
      [10000, 70],
      [15000, 85],
      [20000, 100]
    ]);

    const walking = DEFAULT_SCORING_RULES_V1.categories.WALKING.brackets;
    expect(walking.map((b) => [b.minMeters, b.xp])).toEqual([
      [0, 0],
      [1000, 10],
      [3000, 15],
      [5000, 25],
      [7500, 35],
      [10000, 45],
      [15000, 60],
      [20000, 75]
    ]);

    const cycling = DEFAULT_SCORING_RULES_V1.categories.CYCLING.brackets;
    expect(cycling.map((b) => [b.minMeters, b.xp])).toEqual([
      [0, 0],
      [3000, 10],
      [5000, 20],
      [10000, 35],
      [20000, 45],
      [30000, 60],
      [40000, 70],
      [50000, 85]
    ]);
  });

  it("preserves Gym qualification, working-set bonuses, PB bonus (+5), and max cap (45)", () => {
    const gym = DEFAULT_SCORING_RULES_V1.categories.GYM_WEIGHT_TRAINING;
    expect(gym.minDistinctExercises).toBe(3);
    expect(gym.minWorkingSets).toBe(6);
    expect(gym.excludeWarmupSets).toBe(true);
    expect(gym.baseQualifyingXp).toBe(20);
    expect(gym.verifiedPersonalBestBonusXp).toBe(5);
    expect(gym.maxSessionXp).toBe(45);
  });

  it("rejects client-submitted XP fields on CreateActivityInputSchema (Rule 5)", () => {
    const attempt = CreateActivityInputSchema.safeParse({
      category: "RUNNING",
      title: "Morning 5K",
      utcStartAt: "2026-12-14T06:00:00.000Z",
      durationSeconds: 1800,
      distanceMeters: 5000,
      awardedXp: 9999
    });
    expect(attempt.success).toBe(false);
  });
});
