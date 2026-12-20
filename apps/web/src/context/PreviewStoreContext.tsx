"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  type ActivityCategory,
  type CalculableExercise,
  computeLevelProgress,
  DEFAULT_SCORING_RULES_V1,
  type EvaluatedBadge,
  evaluateUserBadges,
  type ReactionType,
  resolveAthleteRank,
  type ResolvedAthleteRank,
  type ScoringRulesConfig,
  type VerificationStatus
} from "@fitduel/shared";
import { apiFetch } from "@/lib/apiClient";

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
  comments: PreviewComment[];
}

export interface PreviewSquadMember {
  userId: string;
  name: string;
  username: string;
  avatarInitials: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  level?: number;
  weeklyTargetDays: number;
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

export interface UserProfileData {
  id: string;
  email: string;
  username: string;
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
}

export interface ComputedSummaryData {
  todayXp: number;
  weeklyXp: number;
  monthlyXp: number;
  lifetimeXp: number;
  activeDaysThisWeek: number;
  targetStreakWeeks?: number;
  weekDaysCompleted: boolean[];
  weeklyBonusXp: number;
  totalDurationMinutesThisWeek: number;
  activitiesThisWeekCount: number;
  improvement30dPct: number;
  levelInfo: ReturnType<typeof computeLevelProgress>;
  athleteRank?: ResolvedAthleteRank;
}

interface BootstrapResponse {
  user: UserProfileData;
  scoringRules: ScoringRulesConfig;
  ruleVersion: number;
  platformBanner: string;
  maintenanceMode: boolean;
  computedSummary: ComputedSummaryData;
  badges?: EvaluatedBadge[];
  squads: PreviewSquad[];
  activities: PreviewActivity[];
  challenges: PreviewChallenge[];
  notifications: PreviewNotification[];
  measurements: PreviewMeasurement[];
}

export interface NewWorkoutPayload {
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

let clientUidCounter = 3000;
export function createUniqueId(prefix: string): string {
  clientUidCounter += 1;
  return `${prefix}_${Date.now()}_${clientUidCounter}`;
}

const PUBLIC_PATHS = new Set([
  "/welcome",
  "/login",
  "/register",
  "/signup",
  "/auth",
  "/forgot-password"
]);

const EMPTY_SQUAD: PreviewSquad = {
  id: "sq_empty",
  name: "My Squad",
  description: "Create or join a friend squad to compete on weekly consistency.",
  privacy: "INVITE_ONLY",
  inviteToken: "fitduel-invite",
  maxMembers: 15,
  members: []
};

const EMPTY_USER: UserProfileData = {
  id: "",
  email: "",
  username: "athlete",
  onboardingCompleted: true,
  fullName: "FitDuel Athlete",
  avatarInitials: "FD",
  bio: "",
  city: "Bengaluru",
  country: "India",
  timezone: "Asia/Kolkata",
  primaryGoalLabel: "Build Consistency & Strength",
  weeklyTargetDays: 5,
  scheduledNextWeekTargetDays: null,
  hideExactLocation: true,
  hideBodyMeasurements: true,
  profileVisibility: "SQUADS_ONLY",
  connectedProviders: { STRAVA: false, LYFTA: false, HEVY: false }
};

const EMPTY_SUMMARY: ComputedSummaryData = {
  todayXp: 0,
  weeklyXp: 0,
  monthlyXp: 0,
  lifetimeXp: 0,
  activeDaysThisWeek: 0,
  weekDaysCompleted: [false, false, false, false, false, false, false],
  weeklyBonusXp: 0,
  totalDurationMinutesThisWeek: 0,
  activitiesThisWeekCount: 0,
  improvement30dPct: 0,
  levelInfo: computeLevelProgress(0, DEFAULT_SCORING_RULES_V1)
};

interface AppStoreValue {
  hydrated: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  apiError: string | null;
  currentUserId: string;
  userProfile: UserProfileData;
  scoringRules: ScoringRulesConfig;
  ruleVersion: number;
  platformBanner: string;
  maintenanceMode: boolean;
  squads: PreviewSquad[];
  activeSquad: PreviewSquad;
  setActiveSquadId: (id: string) => void;
  activities: PreviewActivity[];
  challenges: PreviewChallenge[];
  notifications: PreviewNotification[];
  measurements: PreviewMeasurement[];
  computedSummary: ComputedSummaryData;
  athleteRank: ResolvedAthleteRank;
  badges: EvaluatedBadge[];
  refreshData: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  register: (input: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<string>;
  updateUserProfile: (patch: {
    fullName?: string;
    bio?: string;
    city?: string;
    primaryGoalLabel?: string;
    weeklyTargetDays?: number;
    hideExactLocation?: boolean;
    hideBodyMeasurements?: boolean;
    completeOnboarding?: boolean;
  }) => Promise<void>;
  logActivity: (payload: NewWorkoutPayload) => Promise<{
    awardedXp: number;
    dailyCapApplied: boolean;
    flaggedForReview: boolean;
  }>;
  deleteActivity: (activityId: string) => Promise<void>;
  toggleReaction: (activityId: string, reaction: ReactionType) => Promise<void>;
  addComment: (activityId: string, body: string) => Promise<void>;
  createSquad: (input: {
    name: string;
    description: string;
    privacy: PreviewSquad["privacy"];
  }) => Promise<void>;
  joinSquadByToken: (token: string) => Promise<PreviewSquad | null>;
  toggleChallengeJoin: (challengeId: string) => Promise<void>;
  createChallenge: (input: {
    title: string;
    challengeType: string;
    description: string;
    targetLabel: string;
    rewardXp: number;
  }) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  addMeasurement: (weightKg: number, waistCm?: number, notes?: string) => Promise<void>;
  updatePrivacyAndIntegrations: (patch: {
    hideExactLocation?: boolean;
    hideBodyMeasurements?: boolean;
    profileVisibility?: "PUBLIC" | "SQUADS_ONLY" | "PRIVATE";
    scheduleWeeklyTarget?: number;
    toggleProvider?: "STRAVA" | "LYFTA" | "HEVY";
  }) => Promise<void>;
  exportUserData: () => Promise<unknown>;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function PreviewStoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [hydrated, setHydrated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfileData>(EMPTY_USER);
  const [scoringRules, setScoringRules] = useState<ScoringRulesConfig>(DEFAULT_SCORING_RULES_V1);
  const [ruleVersion, setRuleVersion] = useState(1);
  const [platformBanner, setPlatformBanner] = useState("");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [squads, setSquads] = useState<PreviewSquad[]>([]);
  const [activeSquadId, setActiveSquadId] = useState<string>("");
  const [activities, setActivities] = useState<PreviewActivity[]>([]);
  const [challenges, setChallenges] = useState<PreviewChallenge[]>([]);
  const [notifications, setNotifications] = useState<PreviewNotification[]>([]);
  const [measurements, setMeasurements] = useState<PreviewMeasurement[]>([]);
  const [computedSummary, setComputedSummary] = useState<ComputedSummaryData>(EMPTY_SUMMARY);
  const [serverBadges, setServerBadges] = useState<EvaluatedBadge[] | null>(null);

  const applyBootstrap = useCallback((data: BootstrapResponse) => {
    setUserProfile(data.user);
    setScoringRules(data.scoringRules);
    setRuleVersion(data.ruleVersion);
    setPlatformBanner(data.platformBanner);
    setMaintenanceMode(data.maintenanceMode);
    setSquads(data.squads);
    setActiveSquadId((prev) =>
      data.squads.some((s) => s.id === prev) ? prev : (data.squads[0]?.id ?? "")
    );
    setActivities(data.activities);
    setChallenges(data.challenges);
    setNotifications(data.notifications);
    setMeasurements(data.measurements);
    setComputedSummary(data.computedSummary);
    setServerBadges(data.badges ?? null);
    setIsAuthenticated(true);
    setApiError(null);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const data = await apiFetch<BootstrapResponse>("/bootstrap", { method: "GET" });
      applyBootstrap(data);
    } catch {
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
      setHydrated(true);
    }
  }, [applyBootstrap]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  // Redirect unauthenticated users away from protected sub-routes (note: `/` renders public landing when logged out)
  useEffect(() => {
    if (!hydrated || isLoading) return;
    const isPublic = pathname === "/" || PUBLIC_PATHS.has(pathname);
    if (!isAuthenticated && !isPublic) {
      const nextParam = encodeURIComponent(
        `${pathname}${typeof window !== "undefined" ? window.location.search : ""}`
      );
      router.replace(`/login?next=${nextParam}`);
    }
  }, [hydrated, isLoading, isAuthenticated, pathname, router]);

  const activeSquad = useMemo(
    () => squads.find((s) => s.id === activeSquadId) ?? squads[0] ?? EMPTY_SQUAD,
    [squads, activeSquadId]
  );

  const athleteRank = useMemo(
    () => computedSummary.athleteRank ?? resolveAthleteRank(computedSummary.levelInfo.level),
    [computedSummary]
  );

  const badges = useMemo(() => {
    if (serverBadges && serverBadges.length > 0) {
      return serverBadges;
    }
    const myActivities = activities.filter((a) => a.userId === userProfile.id);
    return evaluateUserBadges({
      level: computedSummary.levelInfo.level,
      lifetimeXp: computedSummary.lifetimeXp,
      activeDaysThisWeek: computedSummary.activeDaysThisWeek,
      weeklyTargetDays: userProfile.weeklyTargetDays,
      targetStreakWeeks: computedSummary.targetStreakWeeks ?? 0,
      improvement30dPct: computedSummary.improvement30dPct,
      calibratingWorkoutsCount: myActivities.length + 17,
      totalLoggedWorkoutsCount: myActivities.length + 17,
      squadBestConsistencyRank: 1,
      squadsCount: squads.length,
      joinedChallengesCount: challenges.filter((c) => c.joined).length,
      socialInteractionsCount: 1,
      connectedProvidersCount: Object.values(userProfile.connectedProviders).filter(Boolean).length,
      activities: myActivities.map((a) => ({
        category: a.category,
        distanceMeters: a.distanceMeters,
        durationSeconds: a.durationSeconds,
        verificationStatus: a.verificationStatus,
        hasVerifiedPersonalBest: a.hasVerifiedPersonalBest
      }))
    });
  }, [
    serverBadges,
    activities,
    userProfile,
    computedSummary,
    squads.length,
    challenges
  ]);

  async function login(email: string, password: string) {
    await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    await refreshData();
  }

  async function demoLogin() {
    await apiFetch("/auth/demo-login", { method: "POST" });
    await refreshData();
  }

  async function register(input: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }) {
    await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify(input)
    });
    await refreshData();
  }

  async function logout() {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } finally {
      setIsAuthenticated(false);
      setUserProfile(EMPTY_USER);
      setActivities([]);
      setSquads([]);
      router.push("/login");
    }
  }

  async function forgotPassword(email: string): Promise<string> {
    const res = await apiFetch<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email })
    });
    return res.message;
  }

  async function updateUserProfile(patch: {
    fullName?: string;
    bio?: string;
    city?: string;
    primaryGoalLabel?: string;
    weeklyTargetDays?: number;
    hideExactLocation?: boolean;
    hideBodyMeasurements?: boolean;
    completeOnboarding?: boolean;
  }) {
    await apiFetch("/users/me/onboarding", {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
    await refreshData();
  }

  async function logActivity(payload: NewWorkoutPayload) {
    const res = await apiFetch<{
      awardedXp: number;
      dailyCapApplied: boolean;
      flaggedForReview: boolean;
    }>("/activities", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    await refreshData();
    return res;
  }

  async function deleteActivity(activityId: string) {
    await apiFetch(`/activities/${activityId}`, { method: "DELETE" });
    await refreshData();
  }

  async function toggleReaction(activityId: string, reaction: ReactionType) {
    await apiFetch(`/activities/${activityId}/reactions`, {
      method: "POST",
      body: JSON.stringify({ reaction })
    });
    await refreshData();
  }

  async function addComment(activityId: string, body: string) {
    await apiFetch(`/activities/${activityId}/comments`, {
      method: "POST",
      body: JSON.stringify({ body })
    });
    await refreshData();
  }

  async function createSquad(input: {
    name: string;
    description: string;
    privacy: PreviewSquad["privacy"];
  }) {
    const res = await apiFetch<{ squad: PreviewSquad }>("/squads", {
      method: "POST",
      body: JSON.stringify(input)
    });
    await refreshData();
    setActiveSquadId(res.squad.id);
  }

  async function joinSquadByToken(token: string): Promise<PreviewSquad | null> {
    try {
      const res = await apiFetch<{ squad: PreviewSquad }>("/squads/join", {
        method: "POST",
        body: JSON.stringify({ inviteToken: token })
      });
      await refreshData();
      setActiveSquadId(res.squad.id);
      return res.squad;
    } catch {
      return null;
    }
  }

  async function toggleChallengeJoin(challengeId: string) {
    await apiFetch(`/challenges/${challengeId}/toggle`, { method: "POST" });
    await refreshData();
  }

  async function createChallenge(input: {
    title: string;
    challengeType: string;
    description: string;
    targetLabel: string;
    rewardXp: number;
  }) {
    await apiFetch("/challenges", {
      method: "POST",
      body: JSON.stringify({
        squadId: activeSquad.id,
        ...input
      })
    });
    await refreshData();
  }

  async function markAllNotificationsRead() {
    await apiFetch("/notifications/read-all", { method: "POST" });
    await refreshData();
  }

  async function addMeasurement(weightKg: number, waistCm?: number, notes?: string) {
    await apiFetch("/users/me/measurements", {
      method: "POST",
      body: JSON.stringify({ weightKg, waistCm, notes })
    });
    await refreshData();
  }

  async function updatePrivacyAndIntegrations(patch: {
    hideExactLocation?: boolean;
    hideBodyMeasurements?: boolean;
    profileVisibility?: "PUBLIC" | "SQUADS_ONLY" | "PRIVATE";
    scheduleWeeklyTarget?: number;
    toggleProvider?: "STRAVA" | "LYFTA" | "HEVY";
  }) {
    await apiFetch("/users/me/preferences", {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
    await refreshData();
  }

  async function exportUserData(): Promise<unknown> {
    return apiFetch("/users/me/export", { method: "GET" });
  }

  return (
    <AppStoreContext.Provider
      value={{
        hydrated,
        isLoading,
        isAuthenticated,
        apiError,
        currentUserId: userProfile.id,
        userProfile,
        scoringRules,
        ruleVersion,
        platformBanner,
        maintenanceMode,
        squads,
        activeSquad,
        setActiveSquadId,
        activities,
        challenges,
        notifications,
        measurements,
        computedSummary,
        athleteRank,
        badges,
        refreshData,
        login,
        demoLogin,
        register,
        logout,
        forgotPassword,
        updateUserProfile,
        logActivity,
        deleteActivity,
        toggleReaction,
        addComment,
        createSquad,
        joinSquadByToken,
        toggleChallengeJoin,
        createChallenge,
        markAllNotificationsRead,
        addMeasurement,
        updatePrivacyAndIntegrations,
        exportUserData
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function usePreviewStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("usePreviewStore must be used inside PreviewStoreProvider");
  }
  return ctx;
}
