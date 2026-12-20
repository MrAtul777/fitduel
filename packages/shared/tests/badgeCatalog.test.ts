import { describe, expect, it } from "vitest";
import {
  evaluateUserBadges,
  resolveAthleteRank,
  resolveConsistencyCase,
  resolveImprovementCase,
  resolveLeaderboardRankCase,
  resolveRiskCase,
  resolveRoleCase,
  resolveVerificationCase
} from "../src/index.js";

describe("Rank & Case Badge Engine", () => {
  it("resolves Athlete League Ranks across all level thresholds", () => {
    expect(resolveAthleteRank(1).current.tier).toBe("ROOKIE");
    expect(resolveAthleteRank(2).levelsToNextRank).toBe(1);
    expect(resolveAthleteRank(3).current.tier).toBe("BRONZE");
    expect(resolveAthleteRank(6).current.tier).toBe("SILVER");
    expect(resolveAthleteRank(9).current.tier).toBe("GOLD");
    expect(resolveAthleteRank(14).current.tier).toBe("PLATINUM");
    const diamond = resolveAthleteRank(19);
    expect(diamond.current.tier).toBe("DIAMOND");
    expect(diamond.next).toBeNull();
  });

  it("resolves Leaderboard placement rank badges including fair Co-Rank #1 and Calibrating cases", () => {
    expect(resolveLeaderboardRankCase({ rank: 1, isTied: true }).placementCase).toBe("CO_CHAMPION");
    expect(resolveLeaderboardRankCase({ rank: 1, isTied: true }).shortLabel).toBe("Co-#1");
    expect(resolveLeaderboardRankCase({ rank: 1, isTied: false }).placementCase).toBe("CHAMPION");
    expect(resolveLeaderboardRankCase({ rank: 2 }).placementCase).toBe("SILVER_PODIUM");
    expect(resolveLeaderboardRankCase({ rank: 3 }).placementCase).toBe("BRONZE_PODIUM");
    expect(resolveLeaderboardRankCase({ rank: 5 }).placementCase).toBe("TOP_TEN");
    expect(resolveLeaderboardRankCase({ rank: 12 }).placementCase).toBe("CONTENDER");
    expect(resolveLeaderboardRankCase({ rank: null, isCalibrating: true }).placementCase).toBe(
      "CALIBRATING"
    );
  });

  it("resolves Consistency, Improvement, Verification, Role, and Risk cases accurately", () => {
    expect(
      resolveConsistencyCase({ activeDays: 5, targetDays: 5, streakWeeks: 5 }).caseCode
    ).toBe("UNSTOPPABLE_STREAK");
    expect(
      resolveConsistencyCase({ activeDays: 4, targetDays: 4, streakWeeks: 1 }).caseCode
    ).toBe("TARGET_MET");
    expect(resolveConsistencyCase({ activeDays: 4, targetDays: 5 }).caseCode).toBe("FINAL_PUSH");
    expect(resolveConsistencyCase({ activeDays: 0, targetDays: 5 }).caseCode).toBe(
      "REST_PROTECTED"
    );

    expect(resolveImprovementCase(null, 4).caseCode).toBe("CALIBRATING");
    expect(resolveImprovementCase(31.8, 11).caseCode).toBe("BREAKOUT_SURGE");
    expect(resolveImprovementCase(18.4, 20).caseCode).toBe("STRONG_GROWTH");
    expect(resolveImprovementCase(-4.2, 10).caseCode).toBe("REBUILDING");

    expect(resolveVerificationCase("API_VERIFIED").tone).toBe("consistency");
    expect(resolveVerificationCase("SCREENSHOT_CONFIRMED").tone).toBe("info");
    expect(resolveVerificationCase("FLAGGED_PENDING_REVIEW").tone).toBe("warning");
    expect(resolveVerificationCase("REJECTED").tone).toBe("danger");

    expect(resolveRoleCase("OWNER").tone).toBe("gold");
    expect(resolveRoleCase("SUPER_ADMIN", "STAFF").tone).toBe("diamond");

    expect(resolveRiskCase(92).caseCode).toBe("CRITICAL_RISK");
    expect(resolveRiskCase(60).caseCode).toBe("ELEVATED_RISK");
    expect(resolveRiskCase(12).caseCode).toBe("LOW_RISK");
  });

  it("evaluates multi-tier achievement & case badges dynamically from athlete state", () => {
    const badges = evaluateUserBadges({
      level: 8,
      lifetimeXp: 1650,
      activeDaysThisWeek: 5,
      weeklyTargetDays: 5,
      targetStreakWeeks: 5,
      improvement30dPct: 19.4,
      calibratingWorkoutsCount: 21,
      totalLoggedWorkoutsCount: 21,
      squadBestConsistencyRank: 1,
      isCoRankOne: true,
      squadsCount: 2,
      joinedChallengesCount: 2,
      socialInteractionsCount: 4,
      connectedProvidersCount: 1,
      activities: [
        {
          category: "RUNNING",
          distanceMeters: 5400,
          durationSeconds: 1850,
          verificationStatus: "API_VERIFIED"
        },
        {
          category: "GYM_WEIGHT_TRAINING",
          durationSeconds: 3000,
          verificationStatus: "API_VERIFIED",
          hasVerifiedPersonalBest: true,
          workingSetsCount: 12
        },
        {
          category: "YOGA_MOBILITY",
          durationSeconds: 1800,
          verificationStatus: "MANUAL_ATTESTED"
        }
      ]
    });

    const byCode = new Map(badges.map((b) => [b.code, b]));
    expect(byCode.get("CO_RANK_ONE_CHAMPION")?.unlocked).toBe(true);
    expect(byCode.get("FOUR_WEEK_IRON_RHYTHM")?.unlocked).toBe(true);
    expect(byCode.get("EIGHT_WEEK_UNBREAKABLE")?.unlocked).toBe(false);
    expect(byCode.get("GOLD_LEAGUE_ASCENT")?.unlocked).toBe(true);
    expect(byCode.get("DIAMOND_LEGEND_ASCENT")?.unlocked).toBe(false);
    expect(byCode.get("PERSONAL_BEST_BREAKER")?.unlocked).toBe(true);
    expect(byCode.get("HYBRID_MULTISPORT")?.unlocked).toBe(true);
    expect(byCode.get("TRUSTED_VERIFIED_SYNC")?.unlocked).toBe(true);
    expect(byCode.get("SQUAD_CATALYST")?.unlocked).toBe(true);
  });
});
