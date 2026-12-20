import type { ActivityCategory, VerificationStatus } from "../constants/domain.js";

export const BADGE_RANK_TIERS = ["BRONZE", "SILVER", "GOLD", "PLATINUM", "DIAMOND"] as const;
export type BadgeRankTier = (typeof BADGE_RANK_TIERS)[number];

export const ATHLETE_LEAGUE_TIERS = ["ROOKIE", ...BADGE_RANK_TIERS] as const;
export type AthleteLeagueTier = (typeof ATHLETE_LEAGUE_TIERS)[number];

export const BADGE_CASE_CATEGORIES = [
  "RANK",
  "CONSISTENCY",
  "IMPROVEMENT",
  "ACTIVITY",
  "VERIFICATION",
  "SOCIAL"
] as const;
export type BadgeCaseCategory = (typeof BADGE_CASE_CATEGORIES)[number];

export const BADGE_CASE_CATEGORY_LABELS: Record<BadgeCaseCategory, string> = {
  RANK: "Rank & League",
  CONSISTENCY: "Consistency",
  IMPROVEMENT: "Self-Improvement",
  ACTIVITY: "Sport & Volume",
  VERIFICATION: "Verified & Fair Play",
  SOCIAL: "Squad & Challenges"
};

export interface AthleteRankMeta {
  tier: AthleteLeagueTier;
  title: string;
  shortTitle: string;
  minLevel: number;
  maxLevel: number | null;
  tagline: string;
}

export const ATHLETE_RANK_LADDER: readonly AthleteRankMeta[] = [
  {
    tier: "ROOKIE",
    title: "Rookie Starter",
    shortTitle: "Rookie",
    minLevel: 1,
    maxLevel: 2,
    tagline: "Building your initial weekly movement habit"
  },
  {
    tier: "BRONZE",
    title: "Bronze Contender",
    shortTitle: "Bronze",
    minLevel: 3,
    maxLevel: 4,
    tagline: "Showing up across multiple weeks with steady active days"
  },
  {
    tier: "SILVER",
    title: "Silver Vanguard",
    shortTitle: "Silver",
    minLevel: 5,
    maxLevel: 7,
    tagline: "Reliable squad contributor with calibrated personal baseline"
  },
  {
    tier: "GOLD",
    title: "Gold Pacesetter",
    shortTitle: "Gold",
    minLevel: 8,
    maxLevel: 11,
    tagline: "High-consistency athlete setting the pace for your squad"
  },
  {
    tier: "PLATINUM",
    title: "Platinum Apex",
    shortTitle: "Platinum",
    minLevel: 12,
    maxLevel: 16,
    tagline: "Multi-month consistency veteran with sustained growth"
  },
  {
    tier: "DIAMOND",
    title: "Diamond Legend",
    shortTitle: "Diamond",
    minLevel: 17,
    maxLevel: null,
    tagline: "Unbreakable long-term fitness consistency and leadership"
  }
] as const;

export interface ResolvedAthleteRank {
  current: AthleteRankMeta;
  next: AthleteRankMeta | null;
  levelsToNextRank: number;
}

export function resolveAthleteRank(level: number): ResolvedAthleteRank {
  const safeLevel = Math.max(1, Math.floor(level));
  let currentIndex = 0;
  for (let i = 0; i < ATHLETE_RANK_LADDER.length; i += 1) {
    if (safeLevel >= ATHLETE_RANK_LADDER[i]!.minLevel) {
      currentIndex = i;
    }
  }
  const current = ATHLETE_RANK_LADDER[currentIndex]!;
  const next = ATHLETE_RANK_LADDER[currentIndex + 1] ?? null;
  const levelsToNextRank = next ? Math.max(next.minLevel - safeLevel, 0) : 0;

  return {
    current,
    next,
    levelsToNextRank
  };
}

export type LeaderboardPlacementCase =
  | "CO_CHAMPION"
  | "CHAMPION"
  | "SILVER_PODIUM"
  | "BRONZE_PODIUM"
  | "TOP_TEN"
  | "CONTENDER"
  | "CALIBRATING";

export interface ResolvedLeaderboardPlacement {
  placementCase: LeaderboardPlacementCase;
  rank: number | null;
  shortLabel: string;
  fullLabel: string;
  tierTone: "gold" | "silver" | "bronze" | "platinum" | "neutral";
}

export function resolveLeaderboardRankCase(input: {
  rank: number | null;
  isTied?: boolean;
  isCalibrating?: boolean;
}): ResolvedLeaderboardPlacement {
  if (input.isCalibrating || input.rank === null || input.rank <= 0) {
    return {
      placementCase: "CALIBRATING",
      rank: null,
      shortLabel: "—",
      fullLabel: "Calibrating Baseline",
      tierTone: "neutral"
    };
  }

  if (input.rank === 1 && input.isTied) {
    return {
      placementCase: "CO_CHAMPION",
      rank: 1,
      shortLabel: "Co-#1",
      fullLabel: "Co-Rank #1 Champion",
      tierTone: "gold"
    };
  }

  if (input.rank === 1) {
    return {
      placementCase: "CHAMPION",
      rank: 1,
      shortLabel: "#1",
      fullLabel: "Rank #1 Champion",
      tierTone: "gold"
    };
  }

  if (input.rank === 2) {
    return {
      placementCase: "SILVER_PODIUM",
      rank: 2,
      shortLabel: "#2",
      fullLabel: "Rank #2 Silver Podium",
      tierTone: "silver"
    };
  }

  if (input.rank === 3) {
    return {
      placementCase: "BRONZE_PODIUM",
      rank: 3,
      shortLabel: "#3",
      fullLabel: "Rank #3 Bronze Podium",
      tierTone: "bronze"
    };
  }

  if (input.rank <= 10) {
    return {
      placementCase: "TOP_TEN",
      rank: input.rank,
      shortLabel: `#${input.rank}`,
      fullLabel: `Top 10 Contender (#${input.rank})`,
      tierTone: "platinum"
    };
  }

  return {
    placementCase: "CONTENDER",
    rank: input.rank,
    shortLabel: `#${input.rank}`,
    fullLabel: `Squad Contender (#${input.rank})`,
    tierTone: "neutral"
  };
}

export type ConsistencyStatusCase =
  | "UNSTOPPABLE_STREAK"
  | "TARGET_MET"
  | "FINAL_PUSH"
  | "ON_TRACK"
  | "WARMING_UP"
  | "REST_PROTECTED";

export interface ResolvedConsistencyCase {
  caseCode: ConsistencyStatusCase;
  label: string;
  completionPct: number;
  tone: "gold" | "consistency" | "xp" | "info" | "neutral";
}

export function resolveConsistencyCase(input: {
  activeDays: number;
  targetDays: number;
  streakWeeks?: number;
}): ResolvedConsistencyCase {
  const safeTarget = Math.max(input.targetDays, 1);
  const safeActive = Math.max(input.activeDays, 0);
  const completionPct = Math.min(Math.round((safeActive / safeTarget) * 100), 100);
  const streak = input.streakWeeks ?? 0;

  if (completionPct >= 100 && streak >= 4) {
    return {
      caseCode: "UNSTOPPABLE_STREAK",
      label: `100% • ${streak}w Streak`,
      completionPct,
      tone: "gold"
    };
  }

  if (completionPct >= 100) {
    return {
      caseCode: "TARGET_MET",
      label: "Target Met 100%",
      completionPct,
      tone: "consistency"
    };
  }

  const remaining = Math.max(safeTarget - safeActive, 0);
  if (remaining === 1 || completionPct >= 75) {
    return {
      caseCode: "FINAL_PUSH",
      label: remaining === 1 ? "1 Day to Goal" : "Final Push",
      completionPct,
      tone: "xp"
    };
  }

  if (completionPct >= 40) {
    return {
      caseCode: "ON_TRACK",
      label: "On Track",
      completionPct,
      tone: "info"
    };
  }

  if (safeActive >= 1) {
    return {
      caseCode: "WARMING_UP",
      label: "Warming Up",
      completionPct,
      tone: "neutral"
    };
  }

  return {
    caseCode: "REST_PROTECTED",
    label: "Rest Protected",
    completionPct: 0,
    tone: "neutral"
  };
}

export type ImprovementStatusCase =
  | "CALIBRATING"
  | "BREAKOUT_SURGE"
  | "STRONG_GROWTH"
  | "STEADY_GAIN"
  | "REBUILDING";

export interface ResolvedImprovementCase {
  caseCode: ImprovementStatusCase;
  label: string;
  tone: "diamond" | "improve" | "consistency" | "neutral";
}

export function resolveImprovementCase(
  improvementPct: number | null,
  calibratingWorkoutsCount = 6
): ResolvedImprovementCase {
  if (improvementPct === null || calibratingWorkoutsCount < 6) {
    return {
      caseCode: "CALIBRATING",
      label: `Calibrating (${Math.min(calibratingWorkoutsCount, 6)}/6)`,
      tone: "neutral"
    };
  }

  if (improvementPct >= 25) {
    return {
      caseCode: "BREAKOUT_SURGE",
      label: `Breakout +${improvementPct}%`,
      tone: "diamond"
    };
  }

  if (improvementPct >= 10) {
    return {
      caseCode: "STRONG_GROWTH",
      label: `Rising +${improvementPct}%`,
      tone: "improve"
    };
  }

  if (improvementPct >= 0) {
    return {
      caseCode: "STEADY_GAIN",
      label: `Steady +${improvementPct}%`,
      tone: "consistency"
    };
  }

  return {
    caseCode: "REBUILDING",
    label: `Rebuilding ${improvementPct}%`,
    tone: "neutral"
  };
}

export interface ResolvedVerificationCase {
  status: VerificationStatus;
  label: string;
  shortLabel: string;
  tone: "consistency" | "info" | "neutral" | "warning" | "danger";
}

export function resolveVerificationCase(status: VerificationStatus): ResolvedVerificationCase {
  switch (status) {
    case "API_VERIFIED":
      return {
        status,
        label: "API Verified",
        shortLabel: "Verified",
        tone: "consistency"
      };
    case "SCREENSHOT_CONFIRMED":
      return {
        status,
        label: "OCR Verified",
        shortLabel: "OCR",
        tone: "info"
      };
    case "FLAGGED_PENDING_REVIEW":
      return {
        status,
        label: "Fair-Play Hold",
        shortLabel: "Held",
        tone: "warning"
      };
    case "REJECTED":
      return {
        status,
        label: "Rejected Anomaly",
        shortLabel: "Rejected",
        tone: "danger"
      };
    case "MANUAL_ATTESTED":
    default:
      return {
        status: "MANUAL_ATTESTED",
        label: "Manual Attested",
        shortLabel: "Attested",
        tone: "neutral"
      };
  }
}

export type RoleCaseInput = "OWNER" | "ADMIN" | "MEMBER" | "SUPER_ADMIN" | "MODERATOR";

export interface ResolvedRoleCase {
  role: RoleCaseInput;
  label: string;
  tone: "gold" | "diamond" | "platinum" | "info" | "neutral";
}

export function resolveRoleCase(
  role: RoleCaseInput,
  scope: "SQUAD" | "STAFF" = "SQUAD"
): ResolvedRoleCase {
  switch (role) {
    case "SUPER_ADMIN":
      return { role, label: "Super Admin", tone: "diamond" };
    case "MODERATOR":
      return { role, label: "Moderator", tone: "info" };
    case "OWNER":
      return { role, label: "Squad Captain", tone: "gold" };
    case "ADMIN":
      return {
        role,
        label: scope === "STAFF" ? "Platform Admin" : "Squad Co-Admin",
        tone: "platinum"
      };
    case "MEMBER":
    default:
      return { role: "MEMBER", label: "Squad Member", tone: "neutral" };
  }
}

export type RiskSeverityCase = "CRITICAL_RISK" | "ELEVATED_RISK" | "LOW_RISK";

export interface ResolvedRiskCase {
  caseCode: RiskSeverityCase;
  label: string;
  tone: "danger" | "warning" | "consistency";
}

export function resolveRiskCase(riskScore: number): ResolvedRiskCase {
  const clamped = Math.max(0, Math.min(100, Math.round(riskScore)));
  if (clamped >= 80) {
    return {
      caseCode: "CRITICAL_RISK",
      label: `High Risk ${clamped}/100`,
      tone: "danger"
    };
  }
  if (clamped >= 45) {
    return {
      caseCode: "ELEVATED_RISK",
      label: `Review ${clamped}/100`,
      tone: "warning"
    };
  }
  return {
    caseCode: "LOW_RISK",
    label: `Low Risk ${clamped}/100`,
    tone: "consistency"
  };
}

export interface EvaluatedBadge {
  code: string;
  title: string;
  description: string;
  rankTier: BadgeRankTier;
  caseCategory: BadgeCaseCategory;
  caseTriggerLabel: string;
  iconKey:
    | "flame"
    | "trophy"
    | "crown"
    | "trending"
    | "shield"
    | "dumbbell"
    | "users"
    | "sparkles"
    | "medal"
    | "zap";
  xpReward: number;
  unlocked: boolean;
  currentValue: number;
  targetValue: number;
  progressPct: number;
  progressLabel: string;
}

export interface BadgeEvaluationActivitySample {
  category: ActivityCategory;
  distanceMeters?: number | null;
  durationSeconds: number;
  verificationStatus: VerificationStatus;
  hasVerifiedPersonalBest?: boolean;
  workingSetsCount?: number;
}

export interface BadgeEvaluationInput {
  level: number;
  lifetimeXp: number;
  activeDaysThisWeek: number;
  weeklyTargetDays: number;
  targetStreakWeeks: number;
  improvement30dPct: number | null;
  calibratingWorkoutsCount: number;
  totalLoggedWorkoutsCount: number;
  squadBestConsistencyRank: number | null;
  isCoRankOne?: boolean;
  squadsCount: number;
  joinedChallengesCount: number;
  socialInteractionsCount: number;
  connectedProvidersCount: number;
  activities: BadgeEvaluationActivitySample[];
}

function buildBadge(params: {
  code: string;
  title: string;
  description: string;
  rankTier: BadgeRankTier;
  caseCategory: BadgeCaseCategory;
  caseTriggerLabel: string;
  iconKey: EvaluatedBadge["iconKey"];
  xpReward: number;
  currentValue: number;
  targetValue: number;
  unitLabel: string;
  forceUnlocked?: boolean;
}): EvaluatedBadge {
  const safeTarget = Math.max(params.targetValue, 1);
  const safeCurrent = Math.max(0, params.currentValue);
  const unlocked = params.forceUnlocked ?? safeCurrent >= safeTarget;
  const clampedCurrent = unlocked ? Math.max(safeCurrent, safeTarget) : safeCurrent;
  const progressPct = unlocked
    ? 100
    : Math.min(Math.round((safeCurrent / safeTarget) * 100), 99);

  return {
    code: params.code,
    title: params.title,
    description: params.description,
    rankTier: params.rankTier,
    caseCategory: params.caseCategory,
    caseTriggerLabel: params.caseTriggerLabel,
    iconKey: params.iconKey,
    xpReward: params.xpReward,
    unlocked,
    currentValue: Number(clampedCurrent.toFixed(1)),
    targetValue: safeTarget,
    progressPct,
    progressLabel: unlocked
      ? `Unlocked • +${params.xpReward} XP`
      : `${Number(safeCurrent.toFixed(1))} / ${safeTarget} ${params.unitLabel}`
  };
}

export function evaluateUserBadges(input: BadgeEvaluationInput): EvaluatedBadge[] {
  const validActivities = input.activities.filter(
    (a) => a.verificationStatus !== "REJECTED" && a.verificationStatus !== "FLAGGED_PENDING_REVIEW"
  );

  const distinctCategories = new Set(validActivities.map((a) => a.category)).size;
  const verifiedWorkoutsCount = validActivities.filter(
    (a) =>
      a.verificationStatus === "API_VERIFIED" || a.verificationStatus === "SCREENSHOT_CONFIRMED"
  ).length;
  const pbCount = validActivities.filter((a) => a.hasVerifiedPersonalBest).length;

  let maxEnduranceKmEquiv = 0;
  let totalWorkingSets = 0;
  for (const act of validActivities) {
    if (act.category === "SWIMMING" && (act.distanceMeters ?? 0) > 0) {
      // 1000m swim maps to 5.0 km endurance milestone equivalence
      maxEnduranceKmEquiv = Math.max(maxEnduranceKmEquiv, ((act.distanceMeters ?? 0) / 1000) * 5);
    } else if ((act.distanceMeters ?? 0) > 0) {
      maxEnduranceKmEquiv = Math.max(maxEnduranceKmEquiv, (act.distanceMeters ?? 0) / 1000);
    }
    totalWorkingSets += act.workingSetsCount ?? 0;
  }

  const safeTargetDays = Math.max(input.weeklyTargetDays, 1);
  const weeklyGoalPct = Math.min(
    Math.round((input.activeDaysThisWeek / safeTargetDays) * 100),
    100
  );
  const improvementVal = Math.max(0, input.improvement30dPct ?? 0);
  const bestRank = input.squadBestConsistencyRank;
  const isPodium = bestRank !== null && bestRank >= 1 && bestRank <= 3;
  const isRankOne = bestRank === 1 || Boolean(input.isCoRankOne);

  return [
    // 1. CONSISTENCY CASES (Bronze -> Platinum)
    buildBadge({
      code: "FIRST_SHOW_UP",
      title: "First Show-Up",
      description: "Log your very first qualifying workout on FitDuel.",
      rankTier: "BRONZE",
      caseCategory: "CONSISTENCY",
      caseTriggerLabel: "Case: 1st Workout",
      iconKey: "flame",
      xpReward: 15,
      currentValue: input.totalLoggedWorkoutsCount,
      targetValue: 1,
      unitLabel: "workout"
    }),
    buildBadge({
      code: "MIDWEEK_MOMENTUM",
      title: "Mid-Week Momentum",
      description: "Complete at least 3 qualifying active days (≥10 XP) in a single week.",
      rankTier: "BRONZE",
      caseCategory: "CONSISTENCY",
      caseTriggerLabel: "Case: 3 Active Days/Wk",
      iconKey: "zap",
      xpReward: 20,
      currentValue: input.activeDaysThisWeek,
      targetValue: 3,
      unitLabel: "active days"
    }),
    buildBadge({
      code: "WEEKLY_TARGET_100",
      title: "Personal Target Crusher",
      description: "Reach 100% of your personal weekly active-day target (rest days protected).",
      rankTier: "SILVER",
      caseCategory: "CONSISTENCY",
      caseTriggerLabel: "Case: 100% Weekly Goal",
      iconKey: "medal",
      xpReward: 35,
      currentValue: weeklyGoalPct,
      targetValue: 100,
      unitLabel: "% goal",
      forceUnlocked: weeklyGoalPct >= 100 || input.targetStreakWeeks >= 1
    }),
    buildBadge({
      code: "FOUR_WEEK_IRON_RHYTHM",
      title: "4-Week Iron Rhythm",
      description: "Hit your personal weekly active-day target for 4 consecutive weeks.",
      rankTier: "GOLD",
      caseCategory: "CONSISTENCY",
      caseTriggerLabel: "Case: 4-Week Streak",
      iconKey: "flame",
      xpReward: 60,
      currentValue: input.targetStreakWeeks,
      targetValue: 4,
      unitLabel: "weeks"
    }),
    buildBadge({
      code: "EIGHT_WEEK_UNBREAKABLE",
      title: "8-Week Unbreakable",
      description: "Sustain an 8-week consecutive personal consistency streak without burnout.",
      rankTier: "PLATINUM",
      caseCategory: "CONSISTENCY",
      caseTriggerLabel: "Case: 8-Week Streak",
      iconKey: "crown",
      xpReward: 100,
      currentValue: input.targetStreakWeeks,
      targetValue: 8,
      unitLabel: "weeks"
    }),

    // 2. RANK & LEAGUE CASES (Silver -> Diamond)
    buildBadge({
      code: "SQUAD_PODIUM_TOP3",
      title: "Squad Podium Finisher",
      description: "Place in Rank #1, #2, or #3 on your squad's Consistency Leaderboard.",
      rankTier: "SILVER",
      caseCategory: "RANK",
      caseTriggerLabel: "Rank Case: Top 3 Podium",
      iconKey: "medal",
      xpReward: 40,
      currentValue: isPodium ? 3 : bestRank ? Math.max(0, 4 - bestRank) : 0,
      targetValue: 3,
      unitLabel: "podium tier",
      forceUnlocked: isPodium
    }),
    buildBadge({
      code: "CO_RANK_ONE_CHAMPION",
      title: "Co-Rank #1 Champion",
      description: "Claim #1 or fair Co-Rank #1 at 100% consistency on your squad leaderboard.",
      rankTier: "GOLD",
      caseCategory: "RANK",
      caseTriggerLabel: "Rank Case: #1 / Co-#1",
      iconKey: "crown",
      xpReward: 75,
      currentValue: isRankOne ? 1 : weeklyGoalPct >= 80 ? 0.8 : 0.4,
      targetValue: 1,
      unitLabel: "top rank",
      forceUnlocked: isRankOne
    }),
    buildBadge({
      code: "GOLD_LEAGUE_ASCENT",
      title: "Gold Pacesetter League",
      description: "Advance to Level 8+ to enter the Gold Pacesetter Athlete League.",
      rankTier: "PLATINUM",
      caseCategory: "RANK",
      caseTriggerLabel: "Rank Case: Level 8+ Gold",
      iconKey: "trophy",
      xpReward: 90,
      currentValue: input.level,
      targetValue: 8,
      unitLabel: "levels"
    }),
    buildBadge({
      code: "DIAMOND_LEGEND_ASCENT",
      title: "Diamond Legend Rank",
      description: "Reach Level 17+ through sustained lifetime consistency and fair-play XP.",
      rankTier: "DIAMOND",
      caseCategory: "RANK",
      caseTriggerLabel: "Rank Case: Level 17+ Diamond",
      iconKey: "sparkles",
      xpReward: 150,
      currentValue: input.level,
      targetValue: 17,
      unitLabel: "levels"
    }),

    // 3. SELF-IMPROVEMENT CASES (Bronze -> Platinum)
    buildBadge({
      code: "BASELINE_CALIBRATED",
      title: "Baseline Unlocked",
      description: "Complete 6 qualifying workouts to unlock the 30-Day Personal Improvement Board.",
      rankTier: "BRONZE",
      caseCategory: "IMPROVEMENT",
      caseTriggerLabel: "Case: 6 Baseline Workouts",
      iconKey: "trending",
      xpReward: 25,
      currentValue: input.calibratingWorkoutsCount,
      targetValue: 6,
      unitLabel: "workouts"
    }),
    buildBadge({
      code: "PERSONAL_BEST_BREAKER",
      title: "Verified PB Breaker",
      description: "Record a verified Personal Best lift or effort against your 30-day baseline.",
      rankTier: "SILVER",
      caseCategory: "IMPROVEMENT",
      caseTriggerLabel: "Case: Verified PB",
      iconKey: "sparkles",
      xpReward: 35,
      currentValue: pbCount,
      targetValue: 1,
      unitLabel: "verified PB"
    }),
    buildBadge({
      code: "SELF_GROWTH_15",
      title: "Stronger Than Yesterday",
      description: "Achieve +15% or higher 30-day normalized personal improvement.",
      rankTier: "GOLD",
      caseCategory: "IMPROVEMENT",
      caseTriggerLabel: "Case: +15% 30d Growth",
      iconKey: "trending",
      xpReward: 60,
      currentValue: improvementVal,
      targetValue: 15,
      unitLabel: "% growth"
    }),
    buildBadge({
      code: "BREAKOUT_SURGE_30",
      title: "Breakout Month (+30%)",
      description: "Surge +30% or higher above your calibrated 30-day personal baseline.",
      rankTier: "PLATINUM",
      caseCategory: "IMPROVEMENT",
      caseTriggerLabel: "Case: +30% Breakout",
      iconKey: "zap",
      xpReward: 95,
      currentValue: improvementVal,
      targetValue: 30,
      unitLabel: "% growth"
    }),

    // 4. ACTIVITY, VERIFICATION & SOCIAL CASES
    buildBadge({
      code: "ENDURANCE_5K_CLUB",
      title: "5K Endurance Club",
      description: "Complete a ≥5.0 km run/walk/ride/hike or ≥1,000 m swim session.",
      rankTier: "SILVER",
      caseCategory: "ACTIVITY",
      caseTriggerLabel: "Case: ≥5 km / 1000 m",
      iconKey: "medal",
      xpReward: 30,
      currentValue: maxEnduranceKmEquiv,
      targetValue: 5,
      unitLabel: "km eq"
    }),
    buildBadge({
      code: "HYBRID_MULTISPORT",
      title: "Hybrid Multi-Sport",
      description: "Log qualifying workouts across at least 3 distinct sport categories.",
      rankTier: "GOLD",
      caseCategory: "ACTIVITY",
      caseTriggerLabel: "Case: 3+ Sport Categories",
      iconKey: "dumbbell",
      xpReward: 55,
      currentValue: Math.max(distinctCategories, totalWorkingSets >= 25 ? 2 : distinctCategories),
      targetValue: 3,
      unitLabel: "categories"
    }),
    buildBadge({
      code: "TRUSTED_VERIFIED_SYNC",
      title: "Verified Fair-Play Athlete",
      description: "Connect an integration or log 2+ API / OCR verified workouts.",
      rankTier: "SILVER",
      caseCategory: "VERIFICATION",
      caseTriggerLabel: "Case: API / OCR Verified",
      iconKey: "shield",
      xpReward: 35,
      currentValue: Math.max(verifiedWorkoutsCount, input.connectedProvidersCount * 2),
      targetValue: 2,
      unitLabel: "verified logs"
    }),
    buildBadge({
      code: "SQUAD_CATALYST",
      title: "Squad Accountability Catalyst",
      description: "Compete in an active squad, join a challenge, and encourage squadmates.",
      rankTier: "GOLD",
      caseCategory: "SOCIAL",
      caseTriggerLabel: "Case: Squad + Challenge + Cheer",
      iconKey: "users",
      xpReward: 50,
      currentValue:
        (input.squadsCount > 0 ? 1 : 0) +
        (input.joinedChallengesCount > 0 ? 1 : 0) +
        (input.socialInteractionsCount > 0 ? 1 : 0),
      targetValue: 3,
      unitLabel: "pillars"
    })
  ];
}
