import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";
import {
  ACTIVITY_CATEGORIES,
  evaluateDailyActivityBucket,
  evaluateUserBadges,
  REACTION_TYPES,
  VERIFICATION_STATUSES
} from "@fitduel/shared";
import { requireUserAuth } from "../middleware/auth.js";
import { AppError, sendSuccess } from "../middleware/http.js";
import { computeInitials, db, nextId, type StoredActivity } from "../store/database.js";

const ExerciseSetSchema = z.object({
  isWarmup: z.boolean().default(false),
  reps: z.number().int().min(0).max(500).optional(),
  weightKg: z.number().min(0).max(1000).optional()
});

const ExerciseSchema = z.object({
  exerciseCode: z.string().min(1).max(80),
  exerciseName: z.string().min(1).max(120),
  sets: z.array(ExerciseSetSchema).min(1)
});

const CreateActivitySchema = z.object({
  category: z.enum(ACTIVITY_CATEGORIES),
  title: z.string().trim().min(1).max(140),
  description: z.string().trim().max(1000).default(""),
  localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTimeLabel: z.string().trim().min(1).max(32).default("Now"),
  durationSeconds: z.number().int().min(60).max(86400),
  distanceMeters: z.number().min(0).max(500000).optional(),
  lapsOrRounds: z.number().int().min(1).max(200).optional(),
  hasVerifiedPersonalBest: z.boolean().optional(),
  exercises: z.array(ExerciseSchema).optional(),
  verificationStatus: z.enum(VERIFICATION_STATUSES).default("MANUAL_ATTESTED"),
  sourceLabel: z
    .enum([
      "Manual Log",
      "Strava OAuth",
      "Lyfta API",
      "Hevy API",
      "Screenshot OCR",
      "CSV Import"
    ])
    .default("Manual Log")
});

const OnboardingPatchSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(240).optional(),
  city: z.string().trim().max(80).optional(),
  primaryGoalLabel: z.string().trim().min(2).max(100).optional(),
  weeklyTargetDays: z.number().int().min(2).max(6).optional(),
  hideExactLocation: z.boolean().optional(),
  hideBodyMeasurements: z.boolean().optional(),
  completeOnboarding: z.boolean().optional()
});

const PreferencesPatchSchema = z.object({
  hideExactLocation: z.boolean().optional(),
  hideBodyMeasurements: z.boolean().optional(),
  profileVisibility: z.enum(["PUBLIC", "SQUADS_ONLY", "PRIVATE"]).optional(),
  scheduleWeeklyTarget: z.number().int().min(2).max(6).optional(),
  toggleProvider: z.enum(["STRAVA", "LYFTA", "HEVY"]).optional()
});

const MeasurementCreateSchema = z.object({
  weightKg: z.number().min(25).max(350),
  waistCm: z.number().min(35).max(220).optional(),
  notes: z.string().trim().max(200).optional()
});

const SquadCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).default(""),
  privacy: z.enum(["PRIVATE", "INVITE_ONLY", "PUBLIC_COMMUNITY"]).default("INVITE_ONLY")
});

const SquadJoinSchema = z.object({
  inviteToken: z.string().trim().min(3).max(120)
});

const ChallengeCreateSchema = z.object({
  squadId: z.string().min(1),
  title: z.string().trim().min(2).max(120),
  challengeType: z.string().trim().min(2).max(64),
  description: z.string().trim().max(400).default(""),
  targetLabel: z.string().trim().min(1).max(80),
  rewardXp: z.number().int().min(5).max(200).default(40)
});

export const appRouter: ExpressRouter = Router();

appRouter.get("/bootstrap", requireUserAuth, (req, res) => {
  const user = req.authUser!;
  const state = db.read();
  const activeVersion = db.getActiveScoringVersion();
  const summary = db.computeUserSummary(user);

  const userSquads = state.squads
    .filter((sq) => sq.status === "ACTIVE" && sq.members.some((m) => m.userId === user.id))
    .map((sq) => db.serializeSquadForViewer(sq));

  // If user isn't in any squad yet, expose public community squads so UI always has an active squad
  const fallbackSquads =
    userSquads.length > 0
      ? userSquads
      : state.squads
          .filter((sq) => sq.status === "ACTIVE" && sq.privacy === "PUBLIC_COMMUNITY")
          .map((sq) => db.serializeSquadForViewer(sq));

  const visibleSquadMemberIds = new Set<string>([user.id]);
  for (const sq of fallbackSquads) {
    for (const m of sq.members) {
      visibleSquadMemberIds.add(m.userId);
    }
  }

  const visibleActivities = state.activities.filter(
    (a) => visibleSquadMemberIds.has(a.userId) && a.verificationStatus !== "REJECTED"
  );

  const squadIds = new Set(fallbackSquads.map((s) => s.id));
  const challenges = state.challenges
    .filter((c) => squadIds.has(c.squadId))
    .map((c) => ({
      id: c.id,
      squadId: c.squadId,
      title: c.title,
      challengeType: c.challengeType,
      description: c.description,
      dateRangeLabel: c.dateRangeLabel,
      targetLabel: c.targetLabel,
      progressPct: c.progressPct,
      userProgressLabel: c.userProgressLabel,
      participantsCount: c.participantIds.length,
      rewardXp: c.rewardXp,
      joined: c.participantIds.includes(user.id)
    }));

  const notifications = state.notifications.filter((n) => n.userId === user.id);
  const measurements = state.measurements.filter((m) => m.userId === user.id);

  // Evaluate squad standing & multi-tier rank/case badges for the authenticated athlete
  let squadBestConsistencyRank: number | null = null;
  let isCoRankOne = false;
  for (const sq of userSquads) {
    const sorted = [...sq.members].sort((a, b) => {
      const scoreA = Math.min(a.activeDaysThisWeek / Math.max(a.weeklyTargetDays, 1), 1);
      const scoreB = Math.min(b.activeDaysThisWeek / Math.max(b.weeklyTargetDays, 1), 1);
      return scoreB - scoreA || b.targetStreakWeeks - a.targetStreakWeeks;
    });
    let lastPct = -1;
    let lastRank = 1;
    const ranked = sorted.map((m, idx) => {
      const pct = Math.min(
        Math.round((m.activeDaysThisWeek / Math.max(m.weeklyTargetDays, 1)) * 100),
        100
      );
      const rank = idx === 0 ? 1 : pct === lastPct ? lastRank : idx + 1;
      lastPct = pct;
      lastRank = rank;
      return { userId: m.userId, rank, pct };
    });
    const myEntry = ranked.find((r) => r.userId === user.id);
    if (myEntry) {
      if (squadBestConsistencyRank === null || myEntry.rank < squadBestConsistencyRank) {
        squadBestConsistencyRank = myEntry.rank;
      }
      if (myEntry.rank === 1 && ranked.filter((r) => r.rank === 1).length > 1) {
        isCoRankOne = true;
      }
    }
  }

  const userOwnActivities = state.activities.filter((a) => a.userId === user.id);
  const socialInteractionsCount = state.activities.reduce((acc, act) => {
    const reacted = Object.values(act.reactions).some((voters) => voters.includes(user.id)) ? 1 : 0;
    const commented = act.comments.some((c) => c.authorId === user.id) ? 1 : 0;
    return acc + reacted + commented;
  }, 0);

  const badges = evaluateUserBadges({
    level: summary.levelInfo.level,
    lifetimeXp: summary.lifetimeXp,
    activeDaysThisWeek: summary.activeDaysThisWeek,
    weeklyTargetDays: user.weeklyTargetDays,
    targetStreakWeeks: summary.targetStreakWeeks,
    improvement30dPct: summary.improvement30dPct,
    calibratingWorkoutsCount: userOwnActivities.length + (user.baseHistoricalXp > 0 ? 17 : 0),
    totalLoggedWorkoutsCount: userOwnActivities.length + (user.baseHistoricalXp > 0 ? 17 : 0),
    squadBestConsistencyRank,
    isCoRankOne,
    squadsCount: userSquads.length,
    joinedChallengesCount: challenges.filter((c) => c.joined).length,
    socialInteractionsCount,
    connectedProvidersCount: Object.values(user.connectedProviders).filter(Boolean).length,
    activities: userOwnActivities.map((a) => ({
      category: a.category,
      distanceMeters: a.distanceMeters,
      durationSeconds: a.durationSeconds,
      verificationStatus: a.verificationStatus,
      hasVerifiedPersonalBest: a.hasVerifiedPersonalBest,
      workingSetsCount: a.exercises?.reduce(
        (sum, ex) => sum + ex.sets.filter((s) => !s.isWarmup).length,
        0
      )
    }))
  });

  sendSuccess(req, res, {
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      onboardingCompleted: user.onboardingCompleted,
      fullName: user.fullName,
      avatarInitials: user.avatarInitials,
      bio: user.bio,
      city: user.city,
      country: user.country,
      timezone: user.timezone,
      primaryGoalLabel: user.primaryGoalLabel,
      weeklyTargetDays: user.weeklyTargetDays,
      scheduledNextWeekTargetDays: user.scheduledNextWeekTargetDays,
      hideExactLocation: user.hideExactLocation,
      hideBodyMeasurements: user.hideBodyMeasurements,
      profileVisibility: user.profileVisibility,
      connectedProviders: user.connectedProviders
    },
    scoringRules: activeVersion.rulesConfig,
    ruleVersion: activeVersion.versionNumber,
    platformBanner: state.platformSettings.announcementBanner,
    maintenanceMode: state.platformSettings.maintenanceMode,
    computedSummary: summary,
    badges,
    squads: fallbackSquads,
    activities: visibleActivities,
    challenges,
    notifications,
    measurements
  });
});

appRouter.patch("/users/me/onboarding", requireUserAuth, (req, res, next) => {
  try {
    const patch = OnboardingPatchSchema.parse(req.body);
    const userId = req.authUser!.id;
    const updated = db.transact((draft) => {
      const u = draft.users.find((x) => x.id === userId)!;
      if (patch.fullName) {
        u.fullName = patch.fullName;
        u.avatarInitials = computeInitials(patch.fullName);
      }
      if (patch.bio !== undefined) u.bio = patch.bio;
      if (patch.city !== undefined) u.city = patch.city;
      if (patch.primaryGoalLabel !== undefined) u.primaryGoalLabel = patch.primaryGoalLabel;
      if (patch.weeklyTargetDays !== undefined) u.weeklyTargetDays = patch.weeklyTargetDays;
      if (patch.hideExactLocation !== undefined) u.hideExactLocation = patch.hideExactLocation;
      if (patch.hideBodyMeasurements !== undefined) {
        u.hideBodyMeasurements = patch.hideBodyMeasurements;
      }
      if (patch.completeOnboarding) u.onboardingCompleted = true;
      return u;
    });
    sendSuccess(req, res, { onboardingCompleted: updated.onboardingCompleted });
  } catch (err) {
    next(err);
  }
});

appRouter.patch("/users/me/preferences", requireUserAuth, (req, res, next) => {
  try {
    const patch = PreferencesPatchSchema.parse(req.body);
    const userId = req.authUser!.id;
    db.transact((draft) => {
      const u = draft.users.find((x) => x.id === userId)!;
      if (patch.hideExactLocation !== undefined) u.hideExactLocation = patch.hideExactLocation;
      if (patch.hideBodyMeasurements !== undefined) {
        u.hideBodyMeasurements = patch.hideBodyMeasurements;
      }
      if (patch.profileVisibility !== undefined) u.profileVisibility = patch.profileVisibility;
      if (patch.scheduleWeeklyTarget !== undefined) {
        u.scheduledNextWeekTargetDays = patch.scheduleWeeklyTarget;
      }
      if (patch.toggleProvider) {
        u.connectedProviders = {
          ...u.connectedProviders,
          [patch.toggleProvider]: !u.connectedProviders[patch.toggleProvider]
        };
      }
    });
    sendSuccess(req, res, { updated: true });
  } catch (err) {
    next(err);
  }
});

appRouter.post("/users/me/measurements", requireUserAuth, (req, res, next) => {
  try {
    const body = MeasurementCreateSchema.parse(req.body);
    const userId = req.authUser!.id;
    const item = db.transact((draft) => {
      const entry = {
        id: nextId("m"),
        userId,
        recordedDate: new Date().toISOString().slice(0, 10),
        weightKg: body.weightKg,
        waistCm: body.waistCm,
        notes: body.notes
      };
      draft.measurements.push(entry);
      return entry;
    });
    sendSuccess(req, res, { measurement: item }, 201);
  } catch (err) {
    next(err);
  }
});

appRouter.get("/users/me/export", requireUserAuth, (req, res) => {
  const user = req.authUser!;
  const state = db.read();
  const summary = db.computeUserSummary(user);
  sendSuccess(req, res, {
    exportedAt: new Date().toISOString(),
    profile: {
      id: user.id,
      email: user.email,
      username: user.username,
      fullName: user.fullName,
      city: user.city,
      country: user.country,
      timezone: user.timezone,
      weeklyTargetDays: user.weeklyTargetDays,
      hideExactLocation: user.hideExactLocation,
      hideBodyMeasurements: user.hideBodyMeasurements
    },
    summary,
    activities: state.activities.filter((a) => a.userId === user.id),
    privateMeasurements: state.measurements.filter((m) => m.userId === user.id)
  });
});

appRouter.post("/activities", requireUserAuth, (req, res, next) => {
  try {
    const payload = CreateActivitySchema.parse(req.body);
    const user = req.authUser!;
    const activeRuleVersion = db.getActiveScoringVersion();
    const holdThreshold = db.read().platformSettings.suspiciousActivityHoldThreshold;
    const risk = db.evaluateAntiCheatRisk(payload);
    const isFlagged = risk.riskScore >= holdThreshold;

    const result = db.transact((draft) => {
      const sameDayValid = draft.activities.filter(
        (a) =>
          a.userId === user.id &&
          a.localDate === payload.localDate &&
          a.verificationStatus !== "FLAGGED_PENDING_REVIEW" &&
          a.verificationStatus !== "REJECTED"
      );
      const beforeEval = evaluateDailyActivityBucket(sameDayValid, activeRuleVersion.rulesConfig);
      const afterEval = isFlagged
        ? beforeEval
        : evaluateDailyActivityBucket(
            [...sameDayValid, payload],
            activeRuleVersion.rulesConfig
          );
      const incrementalXp = isFlagged
        ? 0
        : Math.max(afterEval.awardedDailyXp - beforeEval.awardedDailyXp, 0);

      const created: StoredActivity = {
        id: nextId("act"),
        userId: user.id,
        userName: user.fullName,
        username: user.username,
        userAvatarInitials: user.avatarInitials,
        category: payload.category,
        title: payload.title,
        description: payload.description || "Logged via FitDuel Activity Tracker.",
        localDate: payload.localDate,
        startTimeLabel: payload.startTimeLabel,
        durationSeconds: payload.durationSeconds,
        distanceMeters: payload.distanceMeters,
        lapsOrRounds: payload.lapsOrRounds,
        hasVerifiedPersonalBest: payload.hasVerifiedPersonalBest,
        exercises: payload.exercises,
        verificationStatus: isFlagged ? "FLAGGED_PENDING_REVIEW" : payload.verificationStatus,
        sourceLabel: payload.sourceLabel,
        awardedXp: incrementalXp,
        reactions: { LIKE: [], FIRE: [], STRONG: [], CLAP: [], CONSISTENT: [] },
        comments: [],
        createdAt: new Date().toISOString()
      };

      draft.activities.unshift(created);

      if (isFlagged) {
        draft.moderationFlags.unshift({
          id: nextId("flg"),
          activityId: created.id,
          userId: user.id,
          username: user.username,
          activityTitle: created.title,
          category: created.category,
          reason: risk.reason ?? "Exceeded automated anti-cheat anomaly threshold",
          riskScore: risk.riskScore,
          status: "PENDING",
          resolvedByEmail: null,
          resolutionNotes: null,
          resolvedAt: null,
          createdAt: new Date().toISOString()
        });
        draft.notifications.unshift({
          id: nextId("notif"),
          userId: user.id,
          title: `Activity Held for Verification: ${created.title}`,
          body: "Automated anti-cheat flagged an unusual metric. XP will unlock once reviewed by moderation.",
          timeLabel: "Just now",
          actionHref: "/",
          read: false,
          createdAt: new Date().toISOString()
        });
      } else {
        draft.xpTransactions.push({
          id: nextId("xpt"),
          userId: user.id,
          activityId: created.id,
          ruleVersion: activeRuleVersion.versionNumber,
          transactionType: "ACTIVITY_AWARD",
          localDate: created.localDate,
          deltaXp: incrementalXp,
          note: `${created.category} (${created.sourceLabel})`,
          createdAt: new Date().toISOString()
        });
        draft.notifications.unshift({
          id: nextId("notif"),
          userId: user.id,
          title: `Workout Logged: ${created.title} (+${incrementalXp} XP)`,
          body: afterEval.dailyCapApplied
            ? `Daily ${activeRuleVersion.rulesConfig.dailyXpCap} XP cap reached! Activity saved to your consistency history.`
            : "Squad leaderboard and consistency progress updated.",
          timeLabel: "Just now",
          actionHref: "/",
          read: false,
          createdAt: new Date().toISOString()
        });
      }

      return {
        activity: created,
        awardedXp: incrementalXp,
        dailyCapApplied: afterEval.dailyCapApplied,
        flaggedForReview: isFlagged
      };
    });

    sendSuccess(req, res, result, 201);
  } catch (err) {
    next(err);
  }
});

appRouter.delete("/activities/:activityId", requireUserAuth, (req, res, next) => {
  try {
    const { activityId } = req.params;
    const user = req.authUser!;
    const activeRuleVersion = db.getActiveScoringVersion();

    db.transact((draft) => {
      const target = draft.activities.find((a) => a.id === activityId);
      if (!target) {
        throw new AppError("ACTIVITY_NOT_FOUND", "Activity not found", 404);
      }
      if (target.userId !== user.id) {
        throw new AppError("FORBIDDEN_ACTIVITY_OWNER", "You can only delete your own workouts", 403);
      }
      draft.activities = draft.activities.filter((a) => a.id !== activityId);
      if (target.awardedXp > 0) {
        draft.xpTransactions.push({
          id: nextId("xpt"),
          userId: user.id,
          activityId: target.id,
          ruleVersion: activeRuleVersion.versionNumber,
          transactionType: "ACTIVITY_REVERSAL",
          localDate: target.localDate,
          deltaXp: -target.awardedXp,
          note: `Deleted activity ${target.title}`,
          createdAt: new Date().toISOString()
        });
      }
      db.recalculateUserDayXp(user.id, target.localDate);
    });

    sendSuccess(req, res, { deleted: true });
  } catch (err) {
    next(err);
  }
});

appRouter.post("/activities/:activityId/reactions", requireUserAuth, (req, res, next) => {
  try {
    const { reaction } = z.object({ reaction: z.enum(REACTION_TYPES) }).parse(req.body);
    const { activityId } = req.params;
    const userId = req.authUser!.id;

    db.transact((draft) => {
      const act = draft.activities.find((a) => a.id === activityId);
      if (!act) throw new AppError("ACTIVITY_NOT_FOUND", "Activity not found", 404);
      const list = act.reactions[reaction] ?? [];
      act.reactions[reaction] = list.includes(userId)
        ? list.filter((id) => id !== userId)
        : [...list, userId];
    });

    sendSuccess(req, res, { toggled: true });
  } catch (err) {
    next(err);
  }
});

appRouter.post("/activities/:activityId/comments", requireUserAuth, (req, res, next) => {
  try {
    const { body } = z.object({ body: z.string().trim().min(1).max(500) }).parse(req.body);
    const { activityId } = req.params;
    const user = req.authUser!;

    const created = db.transact((draft) => {
      const act = draft.activities.find((a) => a.id === activityId);
      if (!act) throw new AppError("ACTIVITY_NOT_FOUND", "Activity not found", 404);
      const comment = {
        id: nextId("cmt"),
        authorId: user.id,
        authorName: user.fullName,
        authorUsername: user.username,
        body,
        createdAtLabel: "Just now",
        createdAt: new Date().toISOString()
      };
      act.comments.push(comment);
      return comment;
    });

    sendSuccess(req, res, { comment: created }, 201);
  } catch (err) {
    next(err);
  }
});

appRouter.post("/squads", requireUserAuth, (req, res, next) => {
  try {
    const body = SquadCreateSchema.parse(req.body);
    const user = req.authUser!;
    const slug = body.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 16);

    const squad = db.transact((draft) => {
      const created = {
        id: nextId("sq"),
        name: body.name,
        description:
          body.description || "Accountability squad focused on weekly consistency.",
        privacy: body.privacy,
        status: "ACTIVE" as const,
        inviteToken: `fitduel-${slug || "squad"}-${Math.floor(100 + Math.random() * 900)}`,
        maxMembers: 15,
        members: [
          {
            userId: user.id,
            role: "OWNER" as const,
            joinedAt: new Date().toISOString()
          }
        ],
        createdAt: new Date().toISOString()
      };
      draft.squads.push(created);
      return db.serializeSquadForViewer(created);
    });

    sendSuccess(req, res, { squad }, 201);
  } catch (err) {
    next(err);
  }
});

appRouter.post("/squads/join", requireUserAuth, (req, res, next) => {
  try {
    const { inviteToken } = SquadJoinSchema.parse(req.body);
    const user = req.authUser!;

    const joined = db.transact((draft) => {
      const sq = draft.squads.find(
        (s) => s.inviteToken === inviteToken && s.status === "ACTIVE"
      );
      if (!sq) {
        throw new AppError("INVALID_INVITE_TOKEN", "Squad invite link is invalid or expired", 404);
      }
      const alreadyMember = sq.members.some((m) => m.userId === user.id);
      if (!alreadyMember) {
        if (sq.members.length >= sq.maxMembers) {
          throw new AppError("SQUAD_FULL", "This squad has reached its 15-member limit", 409);
        }
        sq.members.push({
          userId: user.id,
          role: "MEMBER",
          joinedAt: new Date().toISOString()
        });
      }
      return db.serializeSquadForViewer(sq);
    });

    sendSuccess(req, res, { squad: joined });
  } catch (err) {
    next(err);
  }
});

appRouter.post("/challenges", requireUserAuth, (req, res, next) => {
  try {
    const body = ChallengeCreateSchema.parse(req.body);
    const user = req.authUser!;

    const challenge = db.transact((draft) => {
      const sq = draft.squads.find((s) => s.id === body.squadId && s.status === "ACTIVE");
      if (!sq) throw new AppError("SQUAD_NOT_FOUND", "Squad not found", 404);
      const created = {
        id: nextId("chal"),
        squadId: sq.id,
        creatorId: user.id,
        title: body.title,
        challengeType: body.challengeType,
        description:
          body.description || "Private squad accountability challenge created by squad member.",
        dateRangeLabel: "Starts Today • 7 Days",
        targetLabel: body.targetLabel,
        progressPct: 0,
        userProgressLabel: "Just started",
        participantIds: [user.id],
        rewardXp: body.rewardXp,
        createdAt: new Date().toISOString()
      };
      draft.challenges.unshift(created);
      return created;
    });

    sendSuccess(req, res, { challenge }, 201);
  } catch (err) {
    next(err);
  }
});

appRouter.post("/challenges/:challengeId/toggle", requireUserAuth, (req, res, next) => {
  try {
    const { challengeId } = req.params;
    const userId = req.authUser!.id;

    db.transact((draft) => {
      const chal = draft.challenges.find((c) => c.id === challengeId);
      if (!chal) throw new AppError("CHALLENGE_NOT_FOUND", "Challenge not found", 404);
      if (chal.participantIds.includes(userId)) {
        chal.participantIds = chal.participantIds.filter((id) => id !== userId);
      } else {
        chal.participantIds.push(userId);
      }
    });

    sendSuccess(req, res, { toggled: true });
  } catch (err) {
    next(err);
  }
});

appRouter.post("/notifications/read-all", requireUserAuth, (req, res) => {
  const userId = req.authUser!.id;
  db.transact((draft) => {
    for (const n of draft.notifications) {
      if (n.userId === userId) n.read = true;
    }
  });
  sendSuccess(req, res, { markedRead: true });
});
