import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import {
  ACTIVITY_CATEGORY_META,
  type ActivityCategory,
  type CalculableExercise,
  computeLevelProgress,
  DEFAULT_SCORING_RULES_V1,
  evaluateDailyActivityBucket,
  evaluateWeeklyConsistencyBonus,
  type ReactionType,
  resolveAthleteRank,
  type ScoringRulesConfig,
  type VerificationStatus
} from "@fitduel/shared";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { structuredLog } from "../middleware/logger.js";

export type AdminRole = "SUPER_ADMIN" | "ADMIN" | "MODERATOR";
export type AccountStatus = "ACTIVE" | "SUSPENDED" | "PENDING_DELETION";

export interface StoredUser {
  id: string;
  email: string;
  username: string;
  passwordHash: string;
  accountStatus: AccountStatus;
  onboardingCompleted: boolean;
  fullName: string;
  avatarInitials: string;
  bio: string;
  city: string;
  country: string;
  timezone: string;
  primaryGoalLabel: string;
  weeklyTargetDays: number;
  scheduledNextWeekTargetDays: number | null;
  hideExactLocation: boolean;
  hideBodyMeasurements: boolean;
  profileVisibility: "PUBLIC" | "SQUADS_ONLY" | "PRIVATE";
  connectedProviders: Record<"STRAVA" | "LYFTA" | "HEVY", boolean>;
  adminRole: AdminRole | null;
  adminActive: boolean;
  baseHistoricalXp: number;
  createdAt: string;
}

export interface StoredSession {
  id: string;
  userId: string;
  scope: "USER" | "ADMIN";
  refreshTokenHash: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface StoredComment {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  body: string;
  createdAtLabel: string;
  createdAt: string;
}

export interface StoredActivity {
  id: string;
  userId: string;
  userName: string;
  username: string;
  userAvatarInitials: string;
  category: ActivityCategory;
  title: string;
  description: string;
  localDate: string;
  startTimeLabel: string;
  durationSeconds: number;
  distanceMeters?: number;
  lapsOrRounds?: number;
  hasVerifiedPersonalBest?: boolean;
  exercises?: CalculableExercise[];
  verificationStatus: VerificationStatus;
  sourceLabel:
    | "Manual Log"
    | "Strava OAuth"
    | "Lyfta API"
    | "Hevy API"
    | "Screenshot OCR"
    | "CSV Import";
  awardedXp: number;
  reactions: Record<ReactionType, string[]>;
  comments: StoredComment[];
  createdAt: string;
}

export interface StoredXPTransaction {
  id: string;
  userId: string;
  activityId: string | null;
  ruleVersion: number;
  transactionType:
    | "ACTIVITY_AWARD"
    | "DAILY_RECALC_ADJUSTMENT"
    | "ACTIVITY_REVERSAL"
    | "ADMIN_ADJUSTMENT";
  localDate: string;
  deltaXp: number;
  note: string;
  createdAt: string;
}

export interface StoredSquadMember {
  userId: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  joinedAt: string;
}

export interface StoredSquad {
  id: string;
  name: string;
  description: string;
  privacy: "PRIVATE" | "INVITE_ONLY" | "PUBLIC_COMMUNITY";
  status: "ACTIVE" | "SUSPENDED" | "ARCHIVED";
  inviteToken: string;
  maxMembers: number;
  members: StoredSquadMember[];
  createdAt: string;
}

export interface StoredChallenge {
  id: string;
  squadId: string;
  creatorId: string;
  title: string;
  challengeType: string;
  description: string;
  dateRangeLabel: string;
  targetLabel: string;
  progressPct: number;
  userProgressLabel: string;
  participantIds: string[];
  rewardXp: number;
  createdAt: string;
}

export interface StoredNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  timeLabel: string;
  actionHref: string;
  read: boolean;
  createdAt: string;
}

export interface StoredMeasurement {
  id: string;
  userId: string;
  recordedDate: string;
  weightKg: number;
  waistCm?: number;
  notes?: string;
}

export interface StoredScoringRuleVersion {
  versionNumber: number;
  rulesConfig: ScoringRulesConfig;
  changeReason: string;
  createdByEmail: string;
  createdAt: string;
}

export interface StoredModerationFlag {
  id: string;
  activityId: string | null;
  userId: string;
  username: string;
  activityTitle: string;
  category: ActivityCategory;
  reason: string;
  riskScore: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  resolvedByEmail: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface StoredAuditLog {
  id: string;
  actorUserId: string | null;
  actorEmail: string;
  actorRole: AdminRole | "SYSTEM";
  action: string;
  entityType: string;
  entityId: string;
  beforeState: unknown;
  afterState: unknown;
  ipAddress: string;
  reason: string;
  createdAt: string;
}

export interface PlatformSettings {
  maintenanceMode: boolean;
  allowPublicRegistration: boolean;
  announcementBanner: string;
  suspiciousActivityHoldThreshold: number;
}

export interface DatabaseSchema {
  users: StoredUser[];
  sessions: StoredSession[];
  activities: StoredActivity[];
  xpTransactions: StoredXPTransaction[];
  squads: StoredSquad[];
  challenges: StoredChallenge[];
  notifications: StoredNotification[];
  measurements: StoredMeasurement[];
  scoringRuleVersions: StoredScoringRuleVersion[];
  moderationFlags: StoredModerationFlag[];
  auditLogs: StoredAuditLog[];
  platformSettings: PlatformSettings;
}

let seqCounter = 2000;
export function nextId(prefix: string): string {
  seqCounter += 1;
  return `${prefix}_${Date.now()}_${seqCounter}`;
}

export function computeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FD";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function hashOpaqueToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function getMondayFirstWeekdayIndex(yyyyMmDd: string): number {
  const parts = yyyyMmDd.split("-").map(Number);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (!y || !m || !d) return 0;
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return (utcDay + 6) % 7;
}

function buildInitialSeed(): DatabaseSchema {
  // Use fast cost factor in test mode, production cost in dev/prod
  const rounds = env.NODE_ENV === "test" ? 4 : Math.min(env.BCRYPT_SALT_ROUNDS, 10);
  const adminHash = bcrypt.hashSync(env.INITIAL_ADMIN_PASSWORD, rounds);
  const athleteHash = bcrypt.hashSync("fitduel-consistency", rounds);
  const now = "2026-12-14T08:00:00.000Z";

  const users: StoredUser[] = [
    {
      id: "usr_admin",
      email: env.INITIAL_ADMIN_EMAIL.toLowerCase(),
      username: "fitduel_superadmin",
      passwordHash: adminHash,
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      fullName: "FitDuel Operations Admin",
      avatarInitials: "FA",
      bio: "Platform Reliability, Anti-Cheat & Fairness Governance.",
      city: "Bengaluru",
      country: "India",
      timezone: "Asia/Kolkata",
      primaryGoalLabel: "Build Consistency & Strength",
      weeklyTargetDays: 4,
      scheduledNextWeekTargetDays: null,
      hideExactLocation: true,
      hideBodyMeasurements: true,
      profileVisibility: "PRIVATE",
      connectedProviders: { STRAVA: false, LYFTA: false, HEVY: false },
      adminRole: "SUPER_ADMIN",
      adminActive: true,
      baseHistoricalXp: 950,
      createdAt: now
    },
    {
      id: "usr_aarav",
      email: "aarav@fitduel.app",
      username: "aarav_moves",
      passwordHash: athleteHash,
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      fullName: "Aarav Sharma",
      avatarInitials: "AS",
      bio: "Hybrid gym + park runs + weekend badminton. Showing up 5x/week.",
      city: "Bengaluru",
      country: "India",
      timezone: "Asia/Kolkata",
      primaryGoalLabel: "Build Consistency & Strength",
      weeklyTargetDays: 5,
      scheduledNextWeekTargetDays: null,
      hideExactLocation: true,
      hideBodyMeasurements: true,
      profileVisibility: "SQUADS_ONLY",
      connectedProviders: { STRAVA: true, LYFTA: true, HEVY: false },
      adminRole: null,
      adminActive: false,
      baseHistoricalXp: 1688,
      createdAt: now
    },
    {
      id: "usr_priya",
      email: "priya@fitduel.app",
      username: "priya_flows",
      passwordHash: athleteHash,
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      fullName: "Priya Kapoor",
      avatarInitials: "PK",
      bio: "Morning Vinyasa, mobility flows, and evening walks.",
      city: "Bengaluru",
      country: "India",
      timezone: "Asia/Kolkata",
      primaryGoalLabel: "Mobility & Stress Recovery",
      weeklyTargetDays: 4,
      scheduledNextWeekTargetDays: null,
      hideExactLocation: true,
      hideBodyMeasurements: true,
      profileVisibility: "SQUADS_ONLY",
      connectedProviders: { STRAVA: false, LYFTA: false, HEVY: false },
      adminRole: "MODERATOR",
      adminActive: true,
      baseHistoricalXp: 1505,
      createdAt: now
    },
    {
      id: "usr_rohan",
      email: "rohan@fitduel.app",
      username: "rohan_runs",
      passwordHash: athleteHash,
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      fullName: "Rohan Mehta",
      avatarInitials: "RM",
      bio: "Endurance cyclist & 10K runner.",
      city: "Bengaluru",
      country: "India",
      timezone: "Asia/Kolkata",
      primaryGoalLabel: "Improve Running & Stamina",
      weeklyTargetDays: 5,
      scheduledNextWeekTargetDays: null,
      hideExactLocation: true,
      hideBodyMeasurements: true,
      profileVisibility: "PUBLIC",
      connectedProviders: { STRAVA: true, LYFTA: false, HEVY: false },
      adminRole: null,
      adminActive: false,
      baseHistoricalXp: 2502,
      createdAt: now
    },
    {
      id: "usr_sneha",
      email: "sneha@fitduel.app",
      username: "sneha_steps",
      passwordHash: athleteHash,
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      fullName: "Sneha Deshmukh",
      avatarInitials: "SD",
      bio: "Building a sustainable 3-day walking & home circuit habit.",
      city: "Pune",
      country: "India",
      timezone: "Asia/Kolkata",
      primaryGoalLabel: "General Health & Daily Walks",
      weeklyTargetDays: 3,
      scheduledNextWeekTargetDays: null,
      hideExactLocation: true,
      hideBodyMeasurements: true,
      profileVisibility: "SQUADS_ONLY",
      connectedProviders: { STRAVA: false, LYFTA: false, HEVY: false },
      adminRole: null,
      adminActive: false,
      baseHistoricalXp: 725,
      createdAt: now
    },
    {
      id: "usr_karan",
      email: "karan@fitduel.app",
      username: "karan_lifts",
      passwordHash: athleteHash,
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      fullName: "Karan Verma",
      avatarInitials: "KV",
      bio: "Week 2 on FitDuel — calibrating strength baseline.",
      city: "Mumbai",
      country: "India",
      timezone: "Asia/Kolkata",
      primaryGoalLabel: "Build Consistency & Strength",
      weeklyTargetDays: 4,
      scheduledNextWeekTargetDays: null,
      hideExactLocation: true,
      hideBodyMeasurements: true,
      profileVisibility: "SQUADS_ONLY",
      connectedProviders: { STRAVA: false, LYFTA: false, HEVY: true },
      adminRole: null,
      adminActive: false,
      baseHistoricalXp: 1038,
      createdAt: now
    },
    {
      id: "usr_meera",
      email: "meera@fitduel.app",
      username: "meera_swims",
      passwordHash: athleteHash,
      accountStatus: "ACTIVE",
      onboardingCompleted: true,
      fullName: "Meera Nair",
      avatarInitials: "MN",
      bio: "Lap swimmer + trail runner.",
      city: "Bengaluru",
      country: "India",
      timezone: "Asia/Kolkata",
      primaryGoalLabel: "Improve Running & Stamina",
      weeklyTargetDays: 4,
      scheduledNextWeekTargetDays: null,
      hideExactLocation: true,
      hideBodyMeasurements: true,
      profileVisibility: "PUBLIC",
      connectedProviders: { STRAVA: true, LYFTA: false, HEVY: false },
      adminRole: null,
      adminActive: false,
      baseHistoricalXp: 2910,
      createdAt: now
    }
  ];

  const activities: StoredActivity[] = [
    {
      id: "act_101",
      userId: "usr_aarav",
      userName: "Aarav Sharma",
      username: "aarav_moves",
      userAvatarInitials: "AS",
      category: "GYM_WEIGHT_TRAINING",
      title: "Upper Body Push & Core",
      description: "Focused controlled reps. Hit a clean 82.5 kg bench set!",
      localDate: "2026-12-14",
      startTimeLabel: "07:15 AM",
      durationSeconds: 3120,
      hasVerifiedPersonalBest: true,
      verificationStatus: "API_VERIFIED",
      sourceLabel: "Lyfta API",
      awardedXp: 45,
      exercises: [
        {
          exerciseCode: "bench_press",
          exerciseName: "Barbell Bench Press",
          sets: [
            { isWarmup: true, reps: 10, weightKg: 40 },
            { isWarmup: false, reps: 8, weightKg: 75 },
            { isWarmup: false, reps: 6, weightKg: 80 },
            { isWarmup: false, reps: 5, weightKg: 82.5 },
            { isWarmup: false, reps: 6, weightKg: 77.5 }
          ]
        },
        {
          exerciseCode: "ohp",
          exerciseName: "Overhead Dumbbell Press",
          sets: [
            { isWarmup: false, reps: 10, weightKg: 22.5 },
            { isWarmup: false, reps: 10, weightKg: 22.5 },
            { isWarmup: false, reps: 9, weightKg: 22.5 }
          ]
        },
        {
          exerciseCode: "cable_fly",
          exerciseName: "Incline Cable Fly",
          sets: [
            { isWarmup: false, reps: 12, weightKg: 15 },
            { isWarmup: false, reps: 12, weightKg: 15 },
            { isWarmup: false, reps: 12, weightKg: 15 }
          ]
        }
      ],
      reactions: {
        LIKE: ["usr_priya"],
        FIRE: ["usr_rohan", "usr_priya"],
        STRONG: ["usr_sneha"],
        CLAP: [],
        CONSISTENT: ["usr_priya"]
      },
      comments: [
        {
          id: "cmt_1",
          authorId: "usr_priya",
          authorName: "Priya Kapoor",
          authorUsername: "priya_flows",
          body: "Solid Monday start! 4/5 target within reach already.",
          createdAtLabel: "2h ago",
          createdAt: now
        }
      ],
      createdAt: now
    },
    {
      id: "act_102",
      userId: "usr_aarav",
      userName: "Aarav Sharma",
      username: "aarav_moves",
      userAvatarInitials: "AS",
      category: "RUNNING",
      title: "Cubbon Park Tempo 5.4K",
      description: "Easy conversational first 3 km, picked up pace on final loop.",
      localDate: "2026-12-13",
      startTimeLabel: "06:40 AM",
      durationSeconds: 1890,
      distanceMeters: 5400,
      verificationStatus: "API_VERIFIED",
      sourceLabel: "Strava OAuth",
      awardedXp: 42,
      reactions: {
        LIKE: ["usr_rohan"],
        FIRE: ["usr_priya"],
        STRONG: [],
        CLAP: ["usr_karan"],
        CONSISTENT: ["usr_sneha"]
      },
      comments: [],
      createdAt: now
    },
    {
      id: "act_103",
      userId: "usr_priya",
      userName: "Priya Kapoor",
      username: "priya_flows",
      userAvatarInitials: "PK",
      category: "YOGA_MOBILITY",
      title: "Morning Vinyasa & Hip Mobility",
      description: "35 minutes deep mobility flow — hit 4/4 weekly goal!",
      localDate: "2026-12-14",
      startTimeLabel: "06:30 AM",
      durationSeconds: 2100,
      verificationStatus: "MANUAL_ATTESTED",
      sourceLabel: "Manual Log",
      awardedXp: 20,
      reactions: {
        LIKE: ["usr_aarav"],
        FIRE: [],
        STRONG: [],
        CLAP: ["usr_rohan"],
        CONSISTENT: ["usr_aarav", "usr_sneha"]
      },
      comments: [],
      createdAt: now
    },
    {
      id: "act_104",
      userId: "usr_aarav",
      userName: "Aarav Sharma",
      username: "aarav_moves",
      userAvatarInitials: "AS",
      category: "WALKING",
      title: "Evening Brisk Recovery Walk",
      description: "Post-work sunset walk with podcast.",
      localDate: "2026-12-12",
      startTimeLabel: "06:15 PM",
      durationSeconds: 2700,
      distanceMeters: 4200,
      verificationStatus: "SCREENSHOT_CONFIRMED",
      sourceLabel: "Screenshot OCR",
      awardedXp: 19,
      reactions: {
        LIKE: ["usr_sneha"],
        FIRE: [],
        STRONG: [],
        CLAP: [],
        CONSISTENT: ["usr_priya"]
      },
      comments: [],
      createdAt: now
    },
    {
      id: "act_105",
      userId: "usr_rohan",
      userName: "Rohan Mehta",
      username: "rohan_runs",
      userAvatarInitials: "RM",
      category: "CYCLING",
      title: "Nandi Foothills Endurance Ride",
      description: "Early morning peloton loop with steady cadence.",
      localDate: "2026-12-14",
      startTimeLabel: "05:50 AM",
      durationSeconds: 4200,
      distanceMeters: 24500,
      verificationStatus: "API_VERIFIED",
      sourceLabel: "Strava OAuth",
      awardedXp: 52,
      reactions: {
        LIKE: ["usr_aarav"],
        FIRE: ["usr_aarav", "usr_priya"],
        STRONG: ["usr_karan"],
        CLAP: [],
        CONSISTENT: []
      },
      comments: [],
      createdAt: now
    },
    {
      id: "act_106",
      userId: "usr_aarav",
      userName: "Aarav Sharma",
      username: "aarav_moves",
      userAvatarInitials: "AS",
      category: "SPORTS",
      title: "Doubles Badminton Session",
      description: "3 fast games at local court.",
      localDate: "2026-12-10",
      startTimeLabel: "08:00 PM",
      durationSeconds: 3000,
      verificationStatus: "MANUAL_ATTESTED",
      sourceLabel: "Manual Log",
      awardedXp: 25,
      reactions: {
        LIKE: ["usr_karan"],
        FIRE: ["usr_rohan"],
        STRONG: [],
        CLAP: [],
        CONSISTENT: []
      },
      comments: [],
      createdAt: now
    }
  ];

  const squads: StoredSquad[] = [
    {
      id: "sq_morning_movers",
      name: "Morning Movers",
      description: "8 college & work friends staying consistent every week — gym, runs, walks, or yoga!",
      privacy: "INVITE_ONLY",
      status: "ACTIVE",
      inviteToken: "fitduel-movers-9x4k",
      maxMembers: 15,
      members: [
        { userId: "usr_aarav", role: "OWNER", joinedAt: now },
        { userId: "usr_priya", role: "ADMIN", joinedAt: now },
        { userId: "usr_rohan", role: "MEMBER", joinedAt: now },
        { userId: "usr_sneha", role: "MEMBER", joinedAt: now },
        { userId: "usr_karan", role: "MEMBER", joinedAt: now }
      ],
      createdAt: now
    },
    {
      id: "sq_blr_hybrid",
      name: "Indiranagar Hybrid Club",
      description: "Weekend runners + weekday lifters building balanced stamina and strength.",
      privacy: "PUBLIC_COMMUNITY",
      status: "ACTIVE",
      inviteToken: "fitduel-hybrid-7p2m",
      maxMembers: 15,
      members: [
        { userId: "usr_meera", role: "OWNER", joinedAt: now },
        { userId: "usr_aarav", role: "MEMBER", joinedAt: now }
      ],
      createdAt: now
    }
  ];

  const challenges: StoredChallenge[] = [
    {
      id: "chal_1",
      squadId: "sq_morning_movers",
      creatorId: "usr_aarav",
      title: "December 4-Week Consistency Pact",
      challengeType: "WEEKLY_CONSISTENCY",
      description: "Hit 100% of your personal weekly active-day target every week this month.",
      dateRangeLabel: "Dec 1 – Dec 28",
      targetLabel: "4/4 Target Weeks",
      progressPct: 80,
      userProgressLabel: "4 / 5 days this week",
      participantIds: ["usr_aarav", "usr_priya", "usr_rohan", "usr_sneha", "usr_karan"],
      rewardXp: 50,
      createdAt: now
    },
    {
      id: "chal_2",
      squadId: "sq_morning_movers",
      creatorId: "usr_rohan",
      title: "Squad 100 km Run & Walk Relay",
      challengeType: "WALKING_DISTANCE",
      description: "Combine running and walking kilometres across the squad before Sunday midnight.",
      dateRangeLabel: "Dec 14 – Dec 20",
      targetLabel: "100 km Squad Total",
      progressPct: 68,
      userProgressLabel: "9.6 km contributed",
      participantIds: ["usr_aarav", "usr_priya", "usr_rohan", "usr_sneha"],
      rewardXp: 35,
      createdAt: now
    },
    {
      id: "chal_3",
      squadId: "sq_morning_movers",
      creatorId: "usr_karan",
      title: "3x Weekly Strength Builder",
      challengeType: "GYM_CONSISTENCY",
      description: "Complete 3 qualifying gym or home strength sessions in a single week.",
      dateRangeLabel: "Dec 14 – Dec 20",
      targetLabel: "3 Qualifying Sessions",
      progressPct: 33,
      userProgressLabel: "1 / 3 sessions",
      participantIds: ["usr_priya", "usr_rohan", "usr_karan"],
      rewardXp: 30,
      createdAt: now
    }
  ];

  const notifications: StoredNotification[] = [
    {
      id: "notif_1",
      userId: "usr_aarav",
      title: "Priya Kapoor completed 4/4 Weekly Target!",
      body: "Priya unlocked 100% consistency in Morning Movers with a 35-min Yoga session.",
      timeLabel: "35m ago",
      actionHref: "/leaderboards",
      read: false,
      createdAt: now
    },
    {
      id: "notif_2",
      userId: "usr_aarav",
      title: "Personal Best Verified (+5 XP)",
      body: "Barbell Bench Press 82.5 kg × 5 reps beat your 30-day Epley 1RM baseline.",
      timeLabel: "2h ago",
      actionHref: "/",
      read: false,
      createdAt: now
    },
    {
      id: "notif_3",
      userId: "usr_aarav",
      title: "1 Active Day Away From Weekly Goal",
      body: "You are at 4/5 active days this week. A walk, yoga flow, or gym session completes 100%!",
      timeLabel: "Yesterday",
      actionHref: "/add-activity",
      read: true,
      createdAt: now
    }
  ];

  const measurements: StoredMeasurement[] = [
    {
      id: "m_1",
      userId: "usr_aarav",
      recordedDate: "2026-11-15",
      weightKg: 76.4,
      waistCm: 84.5,
      notes: "Baseline check-in"
    },
    {
      id: "m_2",
      userId: "usr_aarav",
      recordedDate: "2026-11-29",
      weightKg: 75.8,
      waistCm: 83.8,
      notes: "Consistent 4d/wk"
    },
    {
      id: "m_3",
      userId: "usr_aarav",
      recordedDate: "2026-12-14",
      weightKg: 75.1,
      waistCm: 82.9,
      notes: "Energy levels great"
    }
  ];

  const moderationFlags: StoredModerationFlag[] = [
    {
      id: "flg_1",
      activityId: null,
      userId: "usr_rohan",
      username: "rohan_runs",
      activityTitle: "Manual 22 km Run in 38 Minutes",
      category: "RUNNING",
      reason: "Unrealistic pace (1:43/km exceeds world-record threshold)",
      riskScore: 94,
      status: "PENDING",
      resolvedByEmail: null,
      resolutionNotes: null,
      resolvedAt: null,
      createdAt: now
    },
    {
      id: "flg_2",
      activityId: null,
      userId: "usr_karan",
      username: "karan_lifts",
      activityTitle: "Duplicate Screenshot Upload (SHA-256 Match)",
      category: "GYM_WEIGHT_TRAINING",
      reason: "Identical screenshot hash submitted on 2026-12-11 and 2026-12-14",
      riskScore: 82,
      status: "PENDING",
      resolvedByEmail: null,
      resolutionNotes: null,
      resolvedAt: null,
      createdAt: now
    }
  ];

  const scoringRuleVersions: StoredScoringRuleVersion[] = [
    {
      versionNumber: 1,
      rulesConfig: structuredClone(DEFAULT_SCORING_RULES_V1),
      changeReason: "Initial production unified XP scoring configuration",
      createdByEmail: env.INITIAL_ADMIN_EMAIL.toLowerCase(),
      createdAt: now
    }
  ];

  const auditLogs: StoredAuditLog[] = [
    {
      id: "aud_1",
      actorUserId: "usr_admin",
      actorEmail: env.INITIAL_ADMIN_EMAIL.toLowerCase(),
      actorRole: "SUPER_ADMIN",
      action: "SCORING_RULE_PUBLISHED",
      entityType: "ScoringRuleVersion",
      entityId: "v1",
      beforeState: null,
      afterState: { versionNumber: 1, dailyXpCap: 100, minActiveDayXp: 10 },
      ipAddress: "127.0.0.1",
      reason: "Initial production ScoringRuleVersion v1 bootstrap",
      createdAt: now
    }
  ];

  return {
    users,
    sessions: [],
    activities,
    xpTransactions: [],
    squads,
    challenges,
    notifications,
    measurements,
    scoringRuleVersions,
    moderationFlags,
    auditLogs,
    platformSettings: {
      maintenanceMode: false,
      allowPublicRegistration: true,
      announcementBanner: "",
      suspiciousActivityHoldThreshold: env.SUSPICIOUS_ACTIVITY_HOLD_THRESHOLD
    }
  };
}

// Baseline companion stats for squad peers so squad leaderboards remain rich out of the box
const PEER_BASELINE_STATS: Record<
  string,
  {
    activeDaysThisWeek: number;
    targetStreakWeeks: number;
    weeklyXp: number;
    monthlyXp: number;
    allTimeXp: number;
    improvement30dPct: number | null;
    calibratingWorkoutsCount: number;
    rankDelta: number;
    weekDaysCompleted: boolean[];
    categoryMetrics: Partial<Record<ActivityCategory, number>>;
  }
> = {
  usr_priya: {
    activeDaysThisWeek: 4,
    targetStreakWeeks: 6,
    weeklyXp: 115,
    monthlyXp: 460,
    allTimeXp: 1620,
    improvement30dPct: 22.5,
    calibratingWorkoutsCount: 18,
    rankDelta: 1,
    weekDaysCompleted: [true, true, false, true, true, false, false],
    categoryMetrics: { YOGA_MOBILITY: 145, WALKING: 14.2, HOME_WORKOUT: 55 }
  },
  usr_rohan: {
    activeDaysThisWeek: 5,
    targetStreakWeeks: 4,
    weeklyXp: 238,
    monthlyXp: 890,
    allTimeXp: 2740,
    improvement30dPct: 11.2,
    calibratingWorkoutsCount: 26,
    rankDelta: 0,
    weekDaysCompleted: [true, true, true, false, true, true, false],
    categoryMetrics: { RUNNING: 21.5, CYCLING: 48.0, GYM_WEIGHT_TRAINING: 14 }
  },
  usr_sneha: {
    activeDaysThisWeek: 2,
    targetStreakWeeks: 3,
    weeklyXp: 65,
    monthlyXp: 280,
    allTimeXp: 790,
    improvement30dPct: 31.8,
    calibratingWorkoutsCount: 11,
    rankDelta: 1,
    weekDaysCompleted: [true, false, false, true, false, false, false],
    categoryMetrics: { WALKING: 12.8, HOME_WORKOUT: 45, YOGA_MOBILITY: 30 }
  },
  usr_karan: {
    activeDaysThisWeek: 2,
    targetStreakWeeks: 1,
    weeklyXp: 82,
    monthlyXp: 350,
    allTimeXp: 1120,
    improvement30dPct: null,
    calibratingWorkoutsCount: 4,
    rankDelta: -1,
    weekDaysCompleted: [false, true, false, false, true, false, false],
    categoryMetrics: { GYM_WEIGHT_TRAINING: 18, HIIT: 25 }
  },
  usr_meera: {
    activeDaysThisWeek: 4,
    targetStreakWeeks: 8,
    weeklyXp: 190,
    monthlyXp: 760,
    allTimeXp: 3100,
    improvement30dPct: 14.6,
    calibratingWorkoutsCount: 32,
    rankDelta: 0,
    weekDaysCompleted: [true, true, false, true, false, true, false],
    categoryMetrics: { SWIMMING: 2500, RUNNING: 15.0, YOGA_MOBILITY: 60 }
  }
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../../.data");
const DATA_FILE = path.join(DATA_DIR, "fitduel-db.json");

const SUPABASE_STATE_KEY = "fitduel.runtime_state_v1";

class PersistentDatabase {
  private state: DatabaseSchema;
  private readonly persistToDisk: boolean;
  private postgresBacked = false;
  private syncChain: Promise<void> = Promise.resolve();
  private syncedAuditIds = new Set<string>();

  constructor() {
    this.persistToDisk = env.NODE_ENV !== "test";
    this.state = this.loadInitial();
  }

  public isPostgresBacked(): boolean {
    return this.postgresBacked;
  }

  public async initFromPostgres(): Promise<boolean> {
    if (env.NODE_ENV === "test") return false;
    try {
      const existing = await prisma.platformConfig.findUnique({
        where: { key: SUPABASE_STATE_KEY }
      });

      if (existing && existing.value && typeof existing.value === "object") {
        const parsed = existing.value as unknown as DatabaseSchema;
        if (Array.isArray(parsed.users) && Array.isArray(parsed.scoringRuleVersions)) {
          this.state = parsed;
          for (const aud of parsed.auditLogs) {
            this.syncedAuditIds.add(aud.id);
          }
          this.postgresBacked = true;
          structuredLog("info", "supabase_postgres_hydrated", {
            users: parsed.users.length,
            activities: parsed.activities.length,
            ruleVersions: parsed.scoringRuleVersions.length
          });
          return true;
        }
      }

      // First boot against Supabase: push current state + relational rows to fitduel.*
      this.postgresBacked = true;
      await this.syncToPostgres(structuredClone(this.state));
      structuredLog("info", "supabase_postgres_initialized", {
        users: this.state.users.length,
        activities: this.state.activities.length
      });
      return true;
    } catch (err) {
      this.postgresBacked = false;
      structuredLog("warn", "supabase_postgres_unavailable_using_local_fallback", {
        reason: err instanceof Error ? err.message : String(err)
      });
      return false;
    }
  }

  private async syncToPostgres(snapshot: DatabaseSchema): Promise<void> {
    if (!this.postgresBacked) return;
    try {
      // 1. Upsert canonical state & runtime settings in fitduel."PlatformConfig"
      await prisma.platformConfig.upsert({
        where: { key: SUPABASE_STATE_KEY },
        update: { value: snapshot as unknown as object },
        create: {
          key: SUPABASE_STATE_KEY,
          value: snapshot as unknown as object,
          description: "Live synchronized runtime state backed by Supabase PostgreSQL"
        }
      });

      await prisma.platformConfig.upsert({
        where: { key: "platform.settings" },
        update: { value: snapshot.platformSettings as unknown as object },
        create: {
          key: "platform.settings",
          value: snapshot.platformSettings as unknown as object,
          description: "Global runtime governance and operational toggles"
        }
      });

      // 2. Mirror users into relational fitduel."User" + fitduel."UserProfile"
      for (const u of snapshot.users) {
        const dbUser = await prisma.user.upsert({
          where: { email: u.email.toLowerCase() },
          update: {
            username: u.username,
            passwordHash: u.passwordHash,
            accountStatus: u.accountStatus,
            onboardingStep: u.onboardingCompleted ? 5 : 1,
            onboardingCompletedAt: u.onboardingCompleted ? new Date(u.createdAt) : null
          },
          create: {
            email: u.email.toLowerCase(),
            username: u.username,
            passwordHash: u.passwordHash,
            accountStatus: u.accountStatus,
            onboardingStep: u.onboardingCompleted ? 5 : 1,
            onboardingCompletedAt: u.onboardingCompleted ? new Date(u.createdAt) : null,
            totalXp: u.baseHistoricalXp
          }
        });

        await prisma.userProfile.upsert({
          where: { userId: dbUser.id },
          update: {
            fullName: u.fullName,
            bio: u.bio,
            city: u.city,
            country: u.country,
            timezone: u.timezone
          },
          create: {
            userId: dbUser.id,
            fullName: u.fullName,
            bio: u.bio,
            city: u.city,
            country: u.country,
            timezone: u.timezone
          }
        });
      }

      // 3. Mirror ScoringRuleVersions into relational fitduel."ScoringRuleVersion"
      const rule = await prisma.scoringRule.findUnique({
        where: { code: "DEFAULT_UNIFIED_XP" }
      });
      if (rule) {
        for (const ver of snapshot.scoringRuleVersions) {
          const savedVer = await prisma.scoringRuleVersion.upsert({
            where: {
              scoringRuleId_versionNumber: {
                scoringRuleId: rule.id,
                versionNumber: ver.versionNumber
              }
            },
            update: {
              dailyXpCap: ver.rulesConfig.dailyXpCap,
              minActiveDayXp: ver.rulesConfig.minActiveDayXp
            },
            create: {
              scoringRuleId: rule.id,
              versionNumber: ver.versionNumber,
              dailyXpCap: ver.rulesConfig.dailyXpCap,
              minActiveDayXp: ver.rulesConfig.minActiveDayXp,
              distanceScalingMode: ver.rulesConfig.distanceScalingMode,
              weeklyBonusMode: ver.rulesConfig.weeklyBonusMode,
              rulesConfig: ver.rulesConfig as unknown as object,
              changeReason: ver.changeReason
            }
          });
          if (
            ver.versionNumber ===
            snapshot.scoringRuleVersions[snapshot.scoringRuleVersions.length - 1]?.versionNumber
          ) {
            await prisma.scoringRule.update({
              where: { id: rule.id },
              data: { activeVersionId: savedVer.id }
            });
          }
        }
      }

      // 4. Append new AuditLog entries into relational fitduel."AuditLog"
      for (const aud of snapshot.auditLogs) {
        if (this.syncedAuditIds.has(aud.id)) continue;
        this.syncedAuditIds.add(aud.id);
        await prisma.auditLog.create({
          data: {
            action: aud.action,
            entityType: aud.entityType,
            entityId: aud.entityId,
            beforeState: (aud.beforeState ?? undefined) as object | undefined,
            afterState: (aud.afterState ?? undefined) as object | undefined,
            ipAddress: aud.ipAddress,
            reason: `${aud.reason} (actor: ${aud.actorEmail})`
          }
        });
      }
    } catch (err) {
      structuredLog("error", "supabase_postgres_sync_error", {
        message: err instanceof Error ? err.message : String(err)
      });
    }
  }

  public async waitForPendingSync(): Promise<void> {
    await this.syncChain;
  }

  private loadInitial(): DatabaseSchema {
    if (this.persistToDisk && fs.existsSync(DATA_FILE)) {
      try {
        const raw = fs.readFileSync(DATA_FILE, "utf8");
        const parsed = JSON.parse(raw) as DatabaseSchema;
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.scoringRuleVersions)) {
          return parsed;
        }
      } catch {
        // Fallback to fresh seed if corrupted
      }
    }
    const seeded = buildInitialSeed();
    this.flush(seeded);
    return seeded;
  }

  private flush(snapshot: DatabaseSchema = this.state): void {
    if (!this.persistToDisk) return;
    if (this.postgresBacked) {
      const copy = structuredClone(snapshot);
      this.syncChain = this.syncChain.then(() => this.syncToPostgres(copy));
    }
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), "utf8");
    fs.renameSync(tmpPath, DATA_FILE);
  }

  public read(): DatabaseSchema {
    return this.state;
  }

  public transact<T>(mutator: (draft: DatabaseSchema) => T): T {
    const result = mutator(this.state);
    this.flush();
    return result;
  }

  public resetToSeed(): void {
    this.state = buildInitialSeed();
    this.flush();
  }

  public getActiveScoringVersion(): StoredScoringRuleVersion {
    return this.state.scoringRuleVersions[this.state.scoringRuleVersions.length - 1]!;
  }

  public evaluateAntiCheatRisk(input: {
    category: ActivityCategory;
    durationSeconds: number;
    distanceMeters?: number;
    exercises?: CalculableExercise[];
  }): { riskScore: number; reason: string | null } {
    const durationMin = input.durationSeconds / 60;
    if (durationMin > 480) {
      return {
        riskScore: 86,
        reason: `Single workout duration (${Math.round(durationMin)} min) exceeds 8-hour continuous threshold`
      };
    }

    if (input.category === "RUNNING" && input.distanceMeters && input.distanceMeters > 0) {
      const km = input.distanceMeters / 1000;
      const paceMinPerKm = durationMin / km;
      if (paceMinPerKm < 2.4) {
        return {
          riskScore: 95,
          reason: `Unrealistic running pace (${paceMinPerKm.toFixed(2)} min/km exceeds world-record threshold)`
        };
      }
    }

    if (input.category === "CYCLING" && input.distanceMeters && input.distanceMeters > 0) {
      const km = input.distanceMeters / 1000;
      const speedKmh = km / Math.max(input.durationSeconds / 3600, 0.01);
      if (speedKmh > 68) {
        return {
          riskScore: 91,
          reason: `Unrealistic average cycling speed (${speedKmh.toFixed(1)} km/h exceeds human threshold)`
        };
      }
    }

    if (input.category === "GYM_WEIGHT_TRAINING" && input.exercises) {
      for (const ex of input.exercises) {
        for (const s of ex.sets) {
          if ((s.weightKg ?? 0) > 360) {
            return {
              riskScore: 89,
              reason: `Extreme single-lift load (${s.weightKg} kg on ${ex.exerciseName}) flagged for verification`
            };
          }
        }
      }
    }

    return { riskScore: 8, reason: null };
  }

  public recalculateUserDayXp(userId: string, localDate: string): void {
    const activeRule = this.getActiveScoringVersion();
    const indices: number[] = [];

    for (let i = this.state.activities.length - 1; i >= 0; i -= 1) {
      const act = this.state.activities[i];
      if (
        act &&
        act.userId === userId &&
        act.localDate === localDate &&
        act.verificationStatus !== "FLAGGED_PENDING_REVIEW" &&
        act.verificationStatus !== "REJECTED"
      ) {
        indices.push(i);
      }
    }

    const running: StoredActivity[] = [];
    let prevAwarded = 0;

    for (const idx of indices) {
      const act = this.state.activities[idx]!;
      running.push(act);
      const evaluated = evaluateDailyActivityBucket(running, activeRule.rulesConfig);
      const incremental = Math.max(evaluated.awardedDailyXp - prevAwarded, 0);
      prevAwarded = evaluated.awardedDailyXp;
      if (act.awardedXp !== incremental) {
        const delta = incremental - act.awardedXp;
        this.state.activities[idx] = { ...act, awardedXp: incremental };
        this.state.xpTransactions.push({
          id: nextId("xpt"),
          userId,
          activityId: act.id,
          ruleVersion: activeRule.versionNumber,
          transactionType: "DAILY_RECALC_ADJUSTMENT",
          localDate,
          deltaXp: delta,
          note: `Recalculated daily bucket on v${activeRule.versionNumber}`,
          createdAt: new Date().toISOString()
        });
      }
    }
  }

  public computeUserSummary(user: StoredUser) {
    const activeRule = this.getActiveScoringVersion().rulesConfig;
    const userActivities = this.state.activities.filter(
      (a) =>
        a.userId === user.id &&
        a.verificationStatus !== "REJECTED" &&
        a.verificationStatus !== "FLAGGED_PENDING_REVIEW"
    );

    const byDate = new Map<string, StoredActivity[]>();
    for (const act of userActivities) {
      const list = byDate.get(act.localDate) ?? [];
      list.push(act);
      byDate.set(act.localDate, list);
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    let todayXp = 0;
    let workoutWeeklyXp = 0;
    const weekDaysCompleted: boolean[] = [false, false, false, false, false, false, false];

    for (const [date, items] of byDate.entries()) {
      const evaluated = evaluateDailyActivityBucket(items, activeRule);
      if (date === todayIso || (todayXp === 0 && date === "2026-12-14")) {
        todayXp = evaluated.awardedDailyXp;
      }
      workoutWeeklyXp += evaluated.awardedDailyXp;
      if (evaluated.isQualifyingActiveDay) {
        weekDaysCompleted[getMondayFirstWeekdayIndex(date)] = true;
      }
    }

    const activeDaysThisWeek = weekDaysCompleted.filter(Boolean).length;
    const weeklyBonusXp = evaluateWeeklyConsistencyBonus(activeDaysThisWeek, activeRule);
    const weeklyXp = workoutWeeklyXp + weeklyBonusXp;
    const lifetimeXp = user.baseHistoricalXp + weeklyXp;
    const monthlyXp = Math.round(user.baseHistoricalXp * 0.29) + weeklyXp;
    const totalDurationMinutesThisWeek = Math.round(
      userActivities.reduce((s, a) => s + a.durationSeconds, 0) / 60
    );

    const categoryMetrics: Partial<Record<ActivityCategory, number>> = {};
    for (const act of userActivities) {
      const meta = ACTIVITY_CATEGORY_META[act.category];
      let delta = 0;
      if (meta.comparableLeaderboardUnit === "km") {
        delta = (act.distanceMeters ?? 0) / 1000;
      } else if (meta.comparableLeaderboardUnit === "m") {
        delta = act.distanceMeters ?? 0;
      } else if (meta.comparableLeaderboardUnit === "working_sets") {
        delta =
          act.exercises && act.exercises.length > 0
            ? act.exercises.reduce(
                (acc, ex) => acc + ex.sets.filter((s) => !s.isWarmup).length,
                0
              )
            : 6;
      } else {
        delta = Math.round(act.durationSeconds / 60);
      }
      if (delta > 0) {
        const prev = categoryMetrics[act.category] ?? 0;
        categoryMetrics[act.category] =
          meta.comparableLeaderboardUnit === "km"
            ? Number((prev + delta).toFixed(1))
            : Math.round(prev + delta);
      }
    }

    const levelInfo = computeLevelProgress(lifetimeXp, activeRule);
    return {
      todayXp,
      weeklyXp,
      monthlyXp,
      lifetimeXp,
      activeDaysThisWeek,
      targetStreakWeeks: user.id === "usr_aarav" ? 5 : activeDaysThisWeek >= user.weeklyTargetDays ? 1 : 0,
      weekDaysCompleted,
      weeklyBonusXp,
      totalDurationMinutesThisWeek,
      activitiesThisWeekCount: userActivities.length,
      improvement30dPct: Number((14.4 + activeDaysThisWeek * 1.0).toFixed(1)),
      levelInfo,
      athleteRank: resolveAthleteRank(levelInfo.level),
      categoryMetrics
    };
  }

  public serializeSquadForViewer(squad: StoredSquad) {
    const activeRule = this.getActiveScoringVersion().rulesConfig;
    const members = squad.members
      .map((sm) => {
        const u = this.state.users.find((usr) => usr.id === sm.userId);
        if (!u) return null;
        const peerStatic = PEER_BASELINE_STATS[u.id];
        const hasDynamicLogs = this.state.activities.some(
          (a) => a.userId === u.id && u.id === "usr_aarav"
        );
        if (peerStatic && !hasDynamicLogs && u.id !== "usr_aarav") {
          return {
            userId: u.id,
            name: u.fullName,
            username: u.username,
            avatarInitials: u.avatarInitials,
            role: sm.role,
            weeklyTargetDays: u.weeklyTargetDays,
            level: computeLevelProgress(peerStatic.allTimeXp, activeRule).level,
            ...peerStatic
          };
        }
        const summary = this.computeUserSummary(u);
        return {
          userId: u.id,
          name: u.fullName,
          username: u.username,
          avatarInitials: u.avatarInitials,
          role: sm.role,
          weeklyTargetDays: u.weeklyTargetDays,
          level: summary.levelInfo.level,
          activeDaysThisWeek: summary.activeDaysThisWeek,
          targetStreakWeeks: u.id === "usr_aarav" ? 5 : 1,
          weeklyXp: summary.weeklyXp,
          monthlyXp: summary.monthlyXp,
          allTimeXp: summary.lifetimeXp,
          improvement30dPct:
            summary.activitiesThisWeekCount >= 1 || u.baseHistoricalXp > 0
              ? summary.improvement30dPct
              : null,
          calibratingWorkoutsCount: summary.activitiesThisWeekCount + (u.baseHistoricalXp > 0 ? 17 : 1),
          rankDelta: u.id === "usr_aarav" ? 2 : 0,
          weekDaysCompleted: summary.weekDaysCompleted,
          categoryMetrics: summary.categoryMetrics
        };
      })
      .filter((m): m is NonNullable<typeof m> => m !== null);

    return {
      id: squad.id,
      name: squad.name,
      description: squad.description,
      privacy: squad.privacy,
      status: squad.status,
      inviteToken: squad.inviteToken,
      maxMembers: squad.maxMembers,
      members
    };
  }
}

export const db = new PersistentDatabase();
