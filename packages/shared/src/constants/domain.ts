export const ACTIVITY_CATEGORIES = [
  "RUNNING",
  "WALKING",
  "CYCLING",
  "GYM_WEIGHT_TRAINING",
  "HOME_WORKOUT",
  "YOGA_MOBILITY",
  "HIIT",
  "SWIMMING",
  "HIKING",
  "SPORTS",
  "OTHER"
] as const;

export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

export interface ActivityCategoryMeta {
  code: ActivityCategory;
  label: string;
  shortLabel: string;
  measurementKind: "DISTANCE" | "GYM_SETS" | "DURATION_ROUNDS" | "DURATION";
  comparableLeaderboardUnit: "km" | "m" | "working_sets" | "minutes";
  supportsActivityLeaderboard: boolean;
}

export const ACTIVITY_CATEGORY_META: Record<ActivityCategory, ActivityCategoryMeta> = {
  RUNNING: {
    code: "RUNNING",
    label: "Running",
    shortLabel: "Run",
    measurementKind: "DISTANCE",
    comparableLeaderboardUnit: "km",
    supportsActivityLeaderboard: true
  },
  WALKING: {
    code: "WALKING",
    label: "Walking",
    shortLabel: "Walk",
    measurementKind: "DISTANCE",
    comparableLeaderboardUnit: "km",
    supportsActivityLeaderboard: true
  },
  CYCLING: {
    code: "CYCLING",
    label: "Cycling",
    shortLabel: "Cycle",
    measurementKind: "DISTANCE",
    comparableLeaderboardUnit: "km",
    supportsActivityLeaderboard: true
  },
  GYM_WEIGHT_TRAINING: {
    code: "GYM_WEIGHT_TRAINING",
    label: "Gym / Weight Training",
    shortLabel: "Gym",
    measurementKind: "GYM_SETS",
    comparableLeaderboardUnit: "working_sets",
    supportsActivityLeaderboard: true
  },
  HOME_WORKOUT: {
    code: "HOME_WORKOUT",
    label: "Home Workout",
    shortLabel: "Home",
    measurementKind: "DURATION_ROUNDS",
    comparableLeaderboardUnit: "minutes",
    supportsActivityLeaderboard: true
  },
  YOGA_MOBILITY: {
    code: "YOGA_MOBILITY",
    label: "Yoga / Mobility",
    shortLabel: "Yoga",
    measurementKind: "DURATION",
    comparableLeaderboardUnit: "minutes",
    supportsActivityLeaderboard: true
  },
  HIIT: {
    code: "HIIT",
    label: "HIIT",
    shortLabel: "HIIT",
    measurementKind: "DURATION",
    comparableLeaderboardUnit: "minutes",
    supportsActivityLeaderboard: true
  },
  SWIMMING: {
    code: "SWIMMING",
    label: "Swimming",
    shortLabel: "Swim",
    measurementKind: "DISTANCE",
    comparableLeaderboardUnit: "m",
    supportsActivityLeaderboard: true
  },
  HIKING: {
    code: "HIKING",
    label: "Hiking",
    shortLabel: "Hike",
    measurementKind: "DISTANCE",
    comparableLeaderboardUnit: "km",
    supportsActivityLeaderboard: true
  },
  SPORTS: {
    code: "SPORTS",
    label: "Sports (Football, Cricket, Badminton, etc.)",
    shortLabel: "Sports",
    measurementKind: "DURATION",
    comparableLeaderboardUnit: "minutes",
    supportsActivityLeaderboard: true
  },
  OTHER: {
    code: "OTHER",
    label: "Other Physical Activities",
    shortLabel: "Other",
    measurementKind: "DURATION",
    comparableLeaderboardUnit: "minutes",
    supportsActivityLeaderboard: false
  }
};

export const FITNESS_GOALS = [
  "BUILD_MUSCLE",
  "LOSE_FAT",
  "IMPROVE_STAMINA",
  "IMPROVE_STRENGTH",
  "MAINTAIN_FITNESS",
  "IMPROVE_FLEXIBILITY",
  "BUILD_CONSISTENCY",
  "GENERAL_HEALTH"
] as const;

export type FitnessGoal = (typeof FITNESS_GOALS)[number];

export const LEADERBOARD_TYPES = [
  "CONSISTENCY",
  "IMPROVEMENT",
  "ACHIEVEMENT",
  "ACTIVITY_SPECIFIC"
] as const;

export type LeaderboardType = (typeof LEADERBOARD_TYPES)[number];

export const VERIFICATION_STATUSES = [
  "API_VERIFIED",
  "SCREENSHOT_CONFIRMED",
  "MANUAL_ATTESTED",
  "FLAGGED_PENDING_REVIEW",
  "REJECTED"
] as const;

export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const CHALLENGE_TYPES = [
  "WEEKLY_CONSISTENCY",
  "MONTHLY_CONSISTENCY",
  "RUNNING_DISTANCE",
  "WALKING_DISTANCE",
  "GYM_CONSISTENCY",
  "PERSONAL_IMPROVEMENT",
  "SQUAD_VS_SQUAD",
  "CUSTOM_ACTIVITY"
] as const;

export type ChallengeType = (typeof CHALLENGE_TYPES)[number];

export const REACTION_TYPES = ["LIKE", "FIRE", "STRONG", "CLAP", "CONSISTENT"] as const;
export type ReactionType = (typeof REACTION_TYPES)[number];

export const DEFAULT_TIMEZONE = "Asia/Kolkata";
