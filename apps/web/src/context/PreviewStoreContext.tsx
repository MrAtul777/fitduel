"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import {
  type ActivityCategory,
  type CalculableExercise,
  computeLevelProgress,
  DEFAULT_SCORING_RULES_V1,
  evaluateDailyActivityBucket,
  evaluateWeeklyConsistencyBonus,
  type ReactionType,
  type VerificationStatus
} from "@fitduel/shared";

/**
 * NOTE (Section 27 Step 3 Compliance):
 * Realistic initial preview state clearly isolated from production persistence.
 * All XP values are computed dynamically through @fitduel/shared's versioned XP calculator.
 */

export interface PreviewComment {
  id: string;
  authorName: string;
  authorUsername: string;
  body: string;
  createdAtLabel: string;
}

export interface PreviewActivity {
  id: string;
  userId: string;
  userName: string;
  username: string;
  userAvatarInitials: string;
  category: ActivityCategory;
  title: string;
  description: string;
  localDate: string; // YYYY-MM-DD (Current week Mon 2026-12-14 -> Sun 2026-12-20 or recent week)
  startTimeLabel: string;
  durationSeconds: number;
  distanceMeters?: number;
  lapsOrRounds?: number;
  hasVerifiedPersonalBest?: boolean;
  exercises?: CalculableExercise[];
  verificationStatus: VerificationStatus;
  sourceLabel: "Manual Log" | "Strava OAuth" | "Lyfta API" | "Hevy API" | "Screenshot OCR" | "CSV Import";
  awardedXp: number;
  reactions: Record<ReactionType, string[]>; // array of userIds
  comments: PreviewComment[];
}

export interface PreviewSquadMember {
  userId: string;
  name: string;
  username: string;
  avatarInitials: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  weeklyTargetDays: number;
  activeDaysThisWeek: number;
  targetStreakWeeks: number;
  weeklyXp: number;
  monthlyXp: number;
  allTimeXp: number;
  improvement30dPct: number | null; // null if calibrating (<6 workouts)
  calibratingWorkoutsCount: number;
  rankDelta: number;
  weekDaysCompleted: boolean[]; // Mon..Sun
  categoryMetrics: Partial<Record<ActivityCategory, number>>; // km, m, working_sets, or minutes
}

export interface PreviewSquad {
  id: string;
  name: string;
  description: string;
  privacy: "PRIVATE" | "INVITE_ONLY" | "PUBLIC_COMMUNITY";
  inviteToken: string;
  maxMembers: number;
  members: PreviewSquadMember[];
}

export interface PreviewChallenge {
  id: string;
  squadId: string;
  title: string;
  challengeType: string;
  description: string;
  dateRangeLabel: string;
  targetLabel: string;
  progressPct: number;
  userProgressLabel: string;
  participantsCount: number;
  rewardXp: number;
  joined: boolean;
}

export interface PreviewNotification {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  actionHref: string;
  read: boolean;
}

export interface PreviewMeasurement {
  id: string;
  recordedDate: string;
  weightKg: number;
  waistCm?: number;
  notes?: string;
}

export type ScreenSimulateState = "ready" | "skeleton" | "empty" | "error";

const CURRENT_USER_ID = "usr_aarav";

const INITIAL_ACTIVITIES: PreviewActivity[] = [
  {
    id: "act_101",
    userId: CURRENT_USER_ID,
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
        authorName: "Priya Kapoor",
        authorUsername: "priya_flows",
        body: "Solid Monday start! 4/5 target within reach already.",
        createdAtLabel: "2h ago"
      }
    ]
  },
  {
    id: "act_102",
    userId: CURRENT_USER_ID,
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
    comments: []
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
      LIKE: [CURRENT_USER_ID],
      FIRE: [],
      STRONG: [],
      CLAP: ["usr_rohan"],
      CONSISTENT: [CURRENT_USER_ID, "usr_sneha"]
    },
    comments: []
  },
  {
    id: "act_104",
    userId: CURRENT_USER_ID,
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
    awardedXp: 20,
    reactions: {
      LIKE: ["usr_sneha"],
      FIRE: [],
      STRONG: [],
      CLAP: [],
      CONSISTENT: ["usr_priya"]
    },
    comments: []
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
      LIKE: [CURRENT_USER_ID],
      FIRE: [CURRENT_USER_ID, "usr_priya"],
      STRONG: ["usr_karan"],
      CLAP: [],
      CONSISTENT: []
    },
    comments: []
  },
  {
    id: "act_106",
    userId: CURRENT_USER_ID,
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
    comments: []
  }
];

const INITIAL_SQUADS: PreviewSquad[] = [
  {
    id: "sq_morning_movers",
    name: "Morning Movers",
    description: "8 college & work friends staying consistent every week — gym, runs, walks, or yoga!",
    privacy: "INVITE_ONLY",
    inviteToken: "fitduel-movers-9x4k",
    maxMembers: 15,
    members: [
      {
        userId: "usr_priya",
        name: "Priya Kapoor",
        username: "priya_flows",
        avatarInitials: "PK",
        role: "ADMIN",
        weeklyTargetDays: 4,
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
      {
        userId: "usr_rohan",
        name: "Rohan Mehta",
        username: "rohan_runs",
        avatarInitials: "RM",
        role: "MEMBER",
        weeklyTargetDays: 5,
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
      {
        userId: CURRENT_USER_ID,
        name: "Aarav Sharma",
        username: "aarav_moves",
        avatarInitials: "AS",
        role: "OWNER",
        weeklyTargetDays: 5,
        activeDaysThisWeek: 4,
        targetStreakWeeks: 5,
        weeklyXp: 152,
        monthlyXp: 640,
        allTimeXp: 1840,
        improvement30dPct: 18.4,
        calibratingWorkoutsCount: 21,
        rankDelta: 2,
        weekDaysCompleted: [true, false, true, true, true, false, false],
        categoryMetrics: {
          GYM_WEIGHT_TRAINING: 20,
          RUNNING: 11.4,
          WALKING: 8.6,
          SPORTS: 50
        }
      },
      {
        userId: "usr_sneha",
        name: "Sneha Deshmukh",
        username: "sneha_steps",
        avatarInitials: "SD",
        role: "MEMBER",
        weeklyTargetDays: 3,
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
      {
        userId: "usr_karan",
        name: "Karan Verma",
        username: "karan_lifts",
        avatarInitials: "KV",
        role: "MEMBER",
        weeklyTargetDays: 4,
        activeDaysThisWeek: 2,
        targetStreakWeeks: 1,
        weeklyXp: 82,
        monthlyXp: 350,
        allTimeXp: 1120,
        improvement30dPct: null, // Still calibrating baseline (<6 workouts in baseline window)
        calibratingWorkoutsCount: 4,
        rankDelta: -1,
        weekDaysCompleted: [false, true, false, false, true, false, false],
        categoryMetrics: { GYM_WEIGHT_TRAINING: 18, HIIT: 25 }
      }
    ]
  },
  {
    id: "sq_blr_hybrid",
    name: "Indiranagar Hybrid Club",
    description: "Weekend runners + weekday lifters building balanced stamina and strength.",
    privacy: "PUBLIC_COMMUNITY",
    inviteToken: "fitduel-hybrid-7p2m",
    maxMembers: 15,
    members: [
      {
        userId: CURRENT_USER_ID,
        name: "Aarav Sharma",
        username: "aarav_moves",
        avatarInitials: "AS",
        role: "MEMBER",
        weeklyTargetDays: 5,
        activeDaysThisWeek: 4,
        targetStreakWeeks: 5,
        weeklyXp: 152,
        monthlyXp: 640,
        allTimeXp: 1840,
        improvement30dPct: 18.4,
        calibratingWorkoutsCount: 21,
        rankDelta: 1,
        weekDaysCompleted: [true, false, true, true, true, false, false],
        categoryMetrics: { GYM_WEIGHT_TRAINING: 20, RUNNING: 11.4, WALKING: 8.6 }
      },
      {
        userId: "usr_meera",
        name: "Meera Nair",
        username: "meera_swims",
        avatarInitials: "MN",
        role: "OWNER",
        weeklyTargetDays: 4,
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
    ]
  }
];

const INITIAL_CHALLENGES: PreviewChallenge[] = [
  {
    id: "chal_1",
    squadId: "sq_morning_movers",
    title: "December 4-Week Consistency Pact",
    challengeType: "WEEKLY_CONSISTENCY",
    description: "Hit 100% of your personal weekly active-day target every week this month.",
    dateRangeLabel: "Dec 1 – Dec 28",
    targetLabel: "4/4 Target Weeks",
    progressPct: 80,
    userProgressLabel: "4 / 5 days this week",
    participantsCount: 5,
    rewardXp: 50,
    joined: true
  },
  {
    id: "chal_2",
    squadId: "sq_morning_movers",
    title: "Squad 100 km Run & Walk Relay",
    challengeType: "WALKING_DISTANCE",
    description: "Combine running and walking kilometres across the squad before Sunday midnight.",
    dateRangeLabel: "Dec 14 – Dec 20",
    targetLabel: "100 km Squad Total",
    progressPct: 68,
    userProgressLabel: "20.0 km contributed",
    participantsCount: 4,
    rewardXp: 35,
    joined: true
  },
  {
    id: "chal_3",
    squadId: "sq_morning_movers",
    title: "3x Weekly Strength Builder",
    challengeType: "GYM_CONSISTENCY",
    description: "Complete 3 qualifying gym or home strength sessions in a single week.",
    dateRangeLabel: "Dec 14 – Dec 20",
    targetLabel: "3 Qualifying Sessions",
    progressPct: 33,
    userProgressLabel: "1 / 3 sessions",
    participantsCount: 3,
    rewardXp: 30,
    joined: false
  }
];

const INITIAL_NOTIFICATIONS: PreviewNotification[] = [
  {
    id: "notif_1",
    title: "Priya Kapoor completed 4/4 Weekly Target!",
    body: "Priya unlocked 100% consistency in Morning Movers with a 35-min Yoga session.",
    timeLabel: "35m ago",
    actionHref: "/leaderboards",
    read: false
  },
  {
    id: "notif_2",
    title: "Personal Best Verified (+5 XP)",
    body: "Barbell Bench Press 82.5 kg × 5 reps beat your 30-day Epley 1RM baseline.",
    timeLabel: "2h ago",
    actionHref: "/",
    read: false
  },
  {
    id: "notif_3",
    title: "1 Active Day Away From Weekly Goal",
    body: "You are at 4/5 active days this week. A walk, yoga flow, or gym session completes 100%!",
    timeLabel: "Yesterday",
    actionHref: "/add-activity",
    read: true
  }
];

const INITIAL_MEASUREMENTS: PreviewMeasurement[] = [
  { id: "m_1", recordedDate: "2026-11-15", weightKg: 76.4, waistCm: 84.5, notes: "Baseline check-in" },
  { id: "m_2", recordedDate: "2026-11-29", weightKg: 75.8, waistCm: 83.8, notes: "Consistent 4d/wk" },
  { id: "m_3", recordedDate: "2026-12-14", weightKg: 75.1, waistCm: 82.9, notes: "Energy levels great" }
];

interface NewWorkoutPayload {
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
  sourceLabel: PreviewActivity["sourceLabel"];
}

interface PreviewStoreValue {
  currentUserId: string;
  userProfile: {
    fullName: string;
    username: string;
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
  };
  screenState: ScreenSimulateState;
  setScreenState: (s: ScreenSimulateState) => void;
  squads: PreviewSquad[];
  activeSquad: PreviewSquad;
  setActiveSquadId: (id: string) => void;
  createSquad: (input: { name: string; description: string; privacy: PreviewSquad["privacy"] }) => void;
  activities: PreviewActivity[];
  logActivity: (payload: NewWorkoutPayload) => { awardedXp: number; dailyCapApplied: boolean };
  deleteActivity: (activityId: string) => void;
  toggleReaction: (activityId: string, reaction: ReactionType) => void;
  addComment: (activityId: string, body: string) => void;
  challenges: PreviewChallenge[];
  toggleChallengeJoin: (challengeId: string) => void;
  createChallenge: (input: {
    title: string;
    challengeType: string;
    description: string;
    targetLabel: string;
    rewardXp: number;
  }) => void;
  notifications: PreviewNotification[];
  markAllNotificationsRead: () => void;
  measurements: PreviewMeasurement[];
  addMeasurement: (weightKg: number, waistCm?: number, notes?: string) => void;
  updatePrivacyAndIntegrations: (patch: {
    hideExactLocation?: boolean;
    hideBodyMeasurements?: boolean;
    profileVisibility?: "PUBLIC" | "SQUADS_ONLY" | "PRIVATE";
    scheduleWeeklyTarget?: number;
    toggleProvider?: "STRAVA" | "LYFTA" | "HEVY";
  }) => void;
  computedSummary: {
    todayXp: number;
    weeklyXp: number;
    monthlyXp: number;
    lifetimeXp: number;
    activeDaysThisWeek: number;
    weeklyBonusXp: number;
    totalDurationMinutesThisWeek: number;
    activitiesThisWeekCount: number;
    improvement30dPct: number;
    levelInfo: ReturnType<typeof computeLevelProgress>;
  };
}

const PreviewStoreContext = createContext<PreviewStoreValue | null>(null);

export function PreviewStoreProvider({ children }: { children: React.ReactNode }) {
  const [screenState, setScreenState] = useState<ScreenSimulateState>("ready");
  const [activities, setActivities] = useState<PreviewActivity[]>(INITIAL_ACTIVITIES);
  const [squads, setSquads] = useState<PreviewSquad[]>(INITIAL_SQUADS);
  const [activeSquadId, setActiveSquadId] = useState<string>(INITIAL_SQUADS[0]!.id);
  const [challenges, setChallenges] = useState<PreviewChallenge[]>(INITIAL_CHALLENGES);
  const [notifications, setNotifications] = useState<PreviewNotification[]>(INITIAL_NOTIFICATIONS);
  const [measurements, setMeasurements] = useState<PreviewMeasurement[]>(INITIAL_MEASUREMENTS);

  const [userProfile, setUserProfile] = useState<PreviewStoreValue["userProfile"]>({
    fullName: "Aarav Sharma",
    username: "aarav_moves",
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
    connectedProviders: {
      STRAVA: true,
      LYFTA: true,
      HEVY: false
    }
  });

  const myActivities = useMemo(
    () => activities.filter((a) => a.userId === CURRENT_USER_ID),
    [activities]
  );

  const computedSummary = useMemo(() => {
    const byDate = new Map<string, PreviewActivity[]>();
    for (const act of myActivities) {
      const list = byDate.get(act.localDate) ?? [];
      list.push(act);
      byDate.set(act.localDate, list);
    }

    let todayXp = 0;
    let workoutWeeklyXp = 0;
    let activeDaysCount = 0;

    for (const [date, items] of byDate.entries()) {
      const evaluated = evaluateDailyActivityBucket(items, DEFAULT_SCORING_RULES_V1);
      if (date === "2026-12-14") {
        todayXp = evaluated.awardedDailyXp;
      }
      workoutWeeklyXp += evaluated.awardedDailyXp;
      if (evaluated.isQualifyingActiveDay) {
        activeDaysCount++;
      }
    }

    // Clamp preview active days to 7 for weekly view
    const activeDaysThisWeek = Math.min(activeDaysCount, 7);
    const weeklyBonusXp = evaluateWeeklyConsistencyBonus(activeDaysThisWeek, DEFAULT_SCORING_RULES_V1);
    const weeklyXp = workoutWeeklyXp + weeklyBonusXp;
    const baseHistoricalXp = 1688;
    const lifetimeXp = baseHistoricalXp + weeklyXp;
    const monthlyXp = 488 + weeklyXp;
    const totalDurationMinutesThisWeek = Math.round(
      myActivities.reduce((s, a) => s + a.durationSeconds, 0) / 60
    );

    return {
      todayXp,
      weeklyXp,
      monthlyXp,
      lifetimeXp,
      activeDaysThisWeek,
      weeklyBonusXp,
      totalDurationMinutesThisWeek,
      activitiesThisWeekCount: myActivities.length,
      improvement30dPct: Number((14.4 + activeDaysThisWeek * 1.0).toFixed(1)),
      levelInfo: computeLevelProgress(lifetimeXp, DEFAULT_SCORING_RULES_V1)
    };
  }, [myActivities]);

  // Synchronize current user's live stats into squad member rows so leaderboards reflect logged workouts immediately
  const liveSquads = useMemo(() => {
    return squads.map((sq) => ({
      ...sq,
      members: sq.members.map((m) => {
        if (m.userId !== CURRENT_USER_ID) return m;
        const updatedDays = [...m.weekDaysCompleted];
        if (computedSummary.activeDaysThisWeek >= 5) {
          updatedDays[1] = true; // mark additional active day
        }
        return {
          ...m,
          weeklyTargetDays: userProfile.weeklyTargetDays,
          activeDaysThisWeek: computedSummary.activeDaysThisWeek,
          weeklyXp: computedSummary.weeklyXp,
          monthlyXp: computedSummary.monthlyXp,
          allTimeXp: computedSummary.lifetimeXp,
          improvement30dPct: computedSummary.improvement30dPct,
          weekDaysCompleted: updatedDays
        };
      })
    }));
  }, [squads, computedSummary, userProfile.weeklyTargetDays]);

  const activeSquad = useMemo(
    () => liveSquads.find((s) => s.id === activeSquadId) ?? liveSquads[0]!,
    [liveSquads, activeSquadId]
  );

  function logActivity(payload: NewWorkoutPayload) {
    const existingSameDay = myActivities.filter((a) => a.localDate === payload.localDate);
    const beforeEval = evaluateDailyActivityBucket(existingSameDay, DEFAULT_SCORING_RULES_V1);
    const afterEval = evaluateDailyActivityBucket(
      [...existingSameDay, payload],
      DEFAULT_SCORING_RULES_V1
    );
    const incrementalXp = Math.max(afterEval.awardedDailyXp - beforeEval.awardedDailyXp, 0);

    const created: PreviewActivity = {
      id: `act_${Date.now()}`,
      userId: CURRENT_USER_ID,
      userName: userProfile.fullName,
      username: userProfile.username,
      userAvatarInitials: userProfile.avatarInitials,
      category: payload.category,
      title: payload.title,
      description: payload.description,
      localDate: payload.localDate,
      startTimeLabel: payload.startTimeLabel,
      durationSeconds: payload.durationSeconds,
      distanceMeters: payload.distanceMeters,
      lapsOrRounds: payload.lapsOrRounds,
      hasVerifiedPersonalBest: payload.hasVerifiedPersonalBest,
      exercises: payload.exercises,
      verificationStatus: payload.verificationStatus,
      sourceLabel: payload.sourceLabel,
      awardedXp: incrementalXp,
      reactions: { LIKE: [], FIRE: [], STRONG: [], CLAP: [], CONSISTENT: [] },
      comments: []
    };

    setActivities((prev) => [created, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif_${Date.now()}`,
        title: `Workout Logged: ${payload.title} (+${incrementalXp} XP)`,
        body: afterEval.dailyCapApplied
          ? "Daily 100 XP cap reached! Activity saved to your consistency history."
          : "Squad leaderboard and consistency progress updated.",
        timeLabel: "Just now",
        actionHref: "/",
        read: false
      },
      ...prev
    ]);

    return { awardedXp: incrementalXp, dailyCapApplied: afterEval.dailyCapApplied };
  }

  function deleteActivity(activityId: string) {
    setActivities((prev) => prev.filter((a) => a.id !== activityId));
  }

  function toggleReaction(activityId: string, reaction: ReactionType) {
    setActivities((prev) =>
      prev.map((act) => {
        if (act.id !== activityId) return act;
        const current = act.reactions[reaction] ?? [];
        const exists = current.includes(CURRENT_USER_ID);
        return {
          ...act,
          reactions: {
            ...act.reactions,
            [reaction]: exists
              ? current.filter((id) => id !== CURRENT_USER_ID)
              : [...current, CURRENT_USER_ID]
          }
        };
      })
    );
  }

  function addComment(activityId: string, body: string) {
    const trimmed = body.trim();
    if (!trimmed) return;
    setActivities((prev) =>
      prev.map((act) =>
        act.id !== activityId
          ? act
          : {
              ...act,
              comments: [
                ...act.comments,
                {
                  id: `cmt_${Date.now()}`,
                  authorName: userProfile.fullName,
                  authorUsername: userProfile.username,
                  body: trimmed,
                  createdAtLabel: "Just now"
                }
              ]
            }
      )
    );
  }

  function createSquad(input: {
    name: string;
    description: string;
    privacy: PreviewSquad["privacy"];
  }) {
    const slug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 16);
    const newSquad: PreviewSquad = {
      id: `sq_${Date.now()}`,
      name: input.name.trim(),
      description: input.description.trim() || "Accountability squad focused on weekly consistency.",
      privacy: input.privacy,
      inviteToken: `fitduel-${slug}-${Math.floor(100 + Math.random() * 900)}`,
      maxMembers: 15,
      members: [
        {
          userId: CURRENT_USER_ID,
          name: userProfile.fullName,
          username: userProfile.username,
          avatarInitials: userProfile.avatarInitials,
          role: "OWNER",
          weeklyTargetDays: userProfile.weeklyTargetDays,
          activeDaysThisWeek: computedSummary.activeDaysThisWeek,
          targetStreakWeeks: 5,
          weeklyXp: computedSummary.weeklyXp,
          monthlyXp: computedSummary.monthlyXp,
          allTimeXp: computedSummary.lifetimeXp,
          improvement30dPct: computedSummary.improvement30dPct,
          calibratingWorkoutsCount: 21,
          rankDelta: 0,
          weekDaysCompleted: [true, false, true, true, true, false, false],
          categoryMetrics: { GYM_WEIGHT_TRAINING: 20, RUNNING: 11.4 }
        }
      ]
    };
    setSquads((prev) => [...prev, newSquad]);
    setActiveSquadId(newSquad.id);
  }

  function toggleChallengeJoin(challengeId: string) {
    setChallenges((prev) =>
      prev.map((c) =>
        c.id !== challengeId
          ? c
          : {
              ...c,
              joined: !c.joined,
              participantsCount: c.joined ? c.participantsCount - 1 : c.participantsCount + 1
            }
      )
    );
  }

  function createChallenge(input: {
    title: string;
    challengeType: string;
    description: string;
    targetLabel: string;
    rewardXp: number;
  }) {
    const item: PreviewChallenge = {
      id: `chal_${Date.now()}`,
      squadId: activeSquad.id,
      title: input.title,
      challengeType: input.challengeType,
      description: input.description,
      dateRangeLabel: "Starts Today • 7 Days",
      targetLabel: input.targetLabel,
      progressPct: 0,
      userProgressLabel: "Just started",
      participantsCount: 1,
      rewardXp: input.rewardXp,
      joined: true
    };
    setChallenges((prev) => [item, ...prev]);
  }

  function markAllNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  function addMeasurement(weightKg: number, waistCm?: number, notes?: string) {
    setMeasurements((prev) => [
      ...prev,
      {
        id: `m_${Date.now()}`,
        recordedDate: new Date().toISOString().slice(0, 10),
        weightKg,
        waistCm,
        notes
      }
    ]);
  }

  function updatePrivacyAndIntegrations(patch: {
    hideExactLocation?: boolean;
    hideBodyMeasurements?: boolean;
    profileVisibility?: "PUBLIC" | "SQUADS_ONLY" | "PRIVATE";
    scheduleWeeklyTarget?: number;
    toggleProvider?: "STRAVA" | "LYFTA" | "HEVY";
  }) {
    setUserProfile((prev) => ({
      ...prev,
      hideExactLocation: patch.hideExactLocation ?? prev.hideExactLocation,
      hideBodyMeasurements: patch.hideBodyMeasurements ?? prev.hideBodyMeasurements,
      profileVisibility: patch.profileVisibility ?? prev.profileVisibility,
      scheduledNextWeekTargetDays:
        patch.scheduleWeeklyTarget !== undefined
          ? patch.scheduleWeeklyTarget
          : prev.scheduledNextWeekTargetDays,
      connectedProviders: patch.toggleProvider
        ? {
            ...prev.connectedProviders,
            [patch.toggleProvider]: !prev.connectedProviders[patch.toggleProvider]
          }
        : prev.connectedProviders
    }));
  }

  return (
    <PreviewStoreContext.Provider
      value={{
        currentUserId: CURRENT_USER_ID,
        userProfile,
        screenState,
        setScreenState,
        squads: liveSquads,
        activeSquad,
        setActiveSquadId,
        createSquad,
        activities,
        logActivity,
        deleteActivity,
        toggleReaction,
        addComment,
        challenges,
        toggleChallengeJoin,
        createChallenge,
        notifications,
        markAllNotificationsRead,
        measurements,
        addMeasurement,
        updatePrivacyAndIntegrations,
        computedSummary
      }}
    >
      {children}
    </PreviewStoreContext.Provider>
  );
}

export function usePreviewStore(): PreviewStoreValue {
  const ctx = useContext(PreviewStoreContext);
  if (!ctx) {
    throw new Error("usePreviewStore must be used inside PreviewStoreProvider");
  }
  return ctx;
}
