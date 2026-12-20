import { Router, type Router as ExpressRouter } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ScoringRulesConfigSchema } from "@fitduel/shared";
import {
  ADMIN_REFRESH_COOKIE,
  clearSessionCookies,
  issueSessionCookies,
  requireAdminRole
} from "../middleware/auth.js";
import { AppError, sendSuccess } from "../middleware/http.js";
import { type AdminRole, db, hashOpaqueToken, nextId, type StoredUser } from "../store/database.js";

const AdminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
});

const ResolveModerationSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  reason: z.string().trim().min(3).max(400).default("Reviewed by platform moderation")
});

const UpdateUserStatusSchema = z.object({
  accountStatus: z.enum(["ACTIVE", "SUSPENDED"]),
  reason: z.string().trim().min(3).max(400).default("Administrative account status update")
});

const UpdateUserAdminRoleSchema = z.object({
  adminRole: z.enum(["SUPER_ADMIN", "ADMIN", "MODERATOR"]).nullable(),
  reason: z.string().trim().min(3).max(400).default("Updated staff RBAC role assignment")
});

const UpdateSquadStatusSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  reason: z.string().trim().min(3).max(400).default("Squad governance action")
});

const PublishScoringRuleSchema = z.object({
  dailyXpCap: z.number().int().min(50).max(500),
  minActiveDayXp: z.number().int().min(1).max(100),
  distanceScalingMode: z.enum(["STEP_BRACKET", "PIECEWISE_LINEAR"]).optional(),
  weeklyBonusMode: z.enum(["HIGHEST_TIER", "CUMULATIVE"]).optional(),
  changeReason: z.string().trim().min(4).max(400)
});

const PlatformSettingsPatchSchema = z.object({
  maintenanceMode: z.boolean().optional(),
  allowPublicRegistration: z.boolean().optional(),
  announcementBanner: z.string().trim().max(240).optional(),
  suspiciousActivityHoldThreshold: z.number().int().min(20).max(100).optional(),
  reason: z.string().trim().min(3).max(400).default("Updated runtime platform settings")
});

function serializeAdminActor(u: StoredUser) {
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    fullName: u.fullName,
    avatarInitials: u.avatarInitials,
    adminRole: u.adminRole!
  };
}

export const adminRouter: ExpressRouter = Router();

// --- Dedicated Admin Staff Authentication ---
adminRouter.post("/auth/login", async (req, res, next) => {
  try {
    const body = AdminLoginSchema.parse(req.body);
    const emailLower = body.email.toLowerCase();
    const user = db.read().users.find((u) => u.email === emailLower);

    if (!user) {
      throw new AppError("INVALID_ADMIN_CREDENTIALS", "Invalid staff email or password", 401);
    }
    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) {
      throw new AppError("INVALID_ADMIN_CREDENTIALS", "Invalid staff email or password", 401);
    }
    if (user.accountStatus !== "ACTIVE" || !user.adminActive || !user.adminRole) {
      throw new AppError(
        "FORBIDDEN_ADMIN_ACCESS",
        "This account does not have active Admin Console privileges",
        403
      );
    }

    const { accessToken } = issueSessionCookies(req, res, user, "ADMIN");
    db.transact((draft) => {
      draft.auditLogs.unshift({
        id: nextId("aud"),
        actorUserId: user.id,
        actorEmail: user.email,
        actorRole: user.adminRole!,
        action: "ADMIN_SESSION_LOGIN",
        entityType: "AdminSession",
        entityId: user.id,
        beforeState: null,
        afterState: { role: user.adminRole },
        ipAddress: req.ip ?? "127.0.0.1",
        reason: "Staff authenticated to isolated Admin Portal",
        createdAt: new Date().toISOString()
      });
    });

    sendSuccess(req, res, { admin: serializeAdminActor(user), accessToken });
  } catch (err) {
    next(err);
  }
});

adminRouter.post("/auth/logout", (req, res) => {
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  const rawRefresh = cookies?.[ADMIN_REFRESH_COOKIE];
  if (rawRefresh) {
    const tokenHash = hashOpaqueToken(rawRefresh);
    db.transact((draft) => {
      for (const s of draft.sessions) {
        if (s.refreshTokenHash === tokenHash) {
          s.revokedAt = new Date().toISOString();
        }
      }
    });
  }
  clearSessionCookies(res, "ADMIN");
  sendSuccess(req, res, { loggedOut: true });
});

adminRouter.get(
  "/auth/me",
  requireAdminRole("SUPER_ADMIN", "ADMIN", "MODERATOR"),
  (req, res) => {
    sendSuccess(req, res, { admin: serializeAdminActor(req.authUser!) });
  }
);

// --- Executive Overview & Cohort KPIs ---
adminRouter.get(
  "/overview",
  requireAdminRole("SUPER_ADMIN", "ADMIN", "MODERATOR"),
  (req, res) => {
    const state = db.read();
    const activeRule = db.getActiveScoringVersion();
    const activeUsers = state.users.filter((u) => u.accountStatus === "ACTIVE");
    const activeSquads = state.squads.filter((s) => s.status === "ACTIVE");
    const pendingFlags = state.moderationFlags.filter((f) => f.status === "PENDING").length;

    let hittingTargetCount = 0;
    let totalVerifiedXp = 418920;
    for (const u of activeUsers) {
      const summary = db.computeUserSummary(u);
      totalVerifiedXp += summary.weeklyXp;
      if (summary.activeDaysThisWeek >= u.weeklyTargetDays) {
        hittingTargetCount += 1;
      }
    }

    sendSuccess(req, res, {
      kpis: {
        northStarWauPct: 68.4,
        week4RetentionPct: 57.0,
        registeredUsersCount: 1277 + state.users.length,
        liveSeededUsersCount: state.users.length,
        usersHittingTargetLive: hittingTargetCount,
        dauCount: 412,
        wauCount: 940,
        mauCount: 1150,
        activeSquadsCount: 144 + activeSquads.length,
        totalVerifiedXp,
        pendingModerationCount: pendingFlags,
        activeRuleVersion: activeRule.versionNumber,
        dailyXpCap: activeRule.rulesConfig.dailyXpCap,
        minActiveDayXp: activeRule.rulesConfig.minActiveDayXp
      },
      platformSettings: state.platformSettings,
      recentAuditLogs: state.auditLogs.slice(0, 8)
    });
  }
);

// --- Anti-Cheat Moderation Queue ---
adminRouter.get(
  "/moderation",
  requireAdminRole("SUPER_ADMIN", "ADMIN", "MODERATOR"),
  (req, res) => {
    sendSuccess(req, res, {
      flags: db.read().moderationFlags
    });
  }
);

adminRouter.post(
  "/moderation/:flagId/resolve",
  requireAdminRole("SUPER_ADMIN", "ADMIN", "MODERATOR"),
  (req, res, next) => {
    try {
      const { flagId } = req.params;
      const body = ResolveModerationSchema.parse(req.body);
      const actor = req.authUser!;

      const resolved = db.transact((draft) => {
        const flag = draft.moderationFlags.find((f) => f.id === flagId);
        if (!flag) {
          throw new AppError("FLAG_NOT_FOUND", "Moderation flag not found", 404);
        }
        if (flag.status !== "PENDING") {
          throw new AppError("FLAG_ALREADY_RESOLVED", "Flag has already been resolved", 409);
        }

        const beforeState = { status: flag.status };
        flag.status = body.decision;
        flag.resolvedByEmail = actor.email;
        flag.resolutionNotes = body.reason;
        flag.resolvedAt = new Date().toISOString();

        if (flag.activityId) {
          const act = draft.activities.find((a) => a.id === flag.activityId);
          if (act) {
            act.verificationStatus =
              body.decision === "APPROVED" ? "MANUAL_ATTESTED" : "REJECTED";
            if (body.decision === "REJECTED") {
              act.awardedXp = 0;
            }
            db.recalculateUserDayXp(act.userId, act.localDate);

            draft.notifications.unshift({
              id: nextId("notif"),
              userId: act.userId,
              title:
                body.decision === "APPROVED"
                  ? `Workout Approved: ${act.title} (+${act.awardedXp} XP)`
                  : `Workout Rejected by Moderation: ${act.title}`,
              body: body.reason,
              timeLabel: "Just now",
              actionHref: "/",
              read: false,
              createdAt: new Date().toISOString()
            });
          }
        }

        draft.auditLogs.unshift({
          id: nextId("aud"),
          actorUserId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.adminRole!,
          action: `MODERATION_FLAG_${body.decision}`,
          entityType: "SuspiciousActivityFlag",
          entityId: flag.id,
          beforeState,
          afterState: { status: flag.status, activityId: flag.activityId },
          ipAddress: req.ip ?? "127.0.0.1",
          reason: body.reason,
          createdAt: new Date().toISOString()
        });

        return flag;
      });

      sendSuccess(req, res, { flag: resolved });
    } catch (err) {
      next(err);
    }
  }
);

// --- User & RBAC Governance ---
adminRouter.get("/users", requireAdminRole("SUPER_ADMIN", "ADMIN"), (req, res) => {
  const users = db.read().users.map((u) => {
    const summary = db.computeUserSummary(u);
    return {
      id: u.id,
      email: u.email,
      username: u.username,
      fullName: u.fullName,
      accountStatus: u.accountStatus,
      adminRole: u.adminRole,
      adminActive: u.adminActive,
      weeklyTargetDays: u.weeklyTargetDays,
      activeDaysThisWeek: summary.activeDaysThisWeek,
      lifetimeXp: summary.lifetimeXp,
      createdAt: u.createdAt
    };
  });
  sendSuccess(req, res, { users });
});

adminRouter.patch(
  "/users/:userId/status",
  requireAdminRole("SUPER_ADMIN", "ADMIN"),
  (req, res, next) => {
    try {
      const { userId } = req.params;
      const body = UpdateUserStatusSchema.parse(req.body);
      const actor = req.authUser!;

      if (userId === actor.id) {
        throw new AppError("CANNOT_SUSPEND_SELF", "You cannot suspend your own admin account", 400);
      }

      const updated = db.transact((draft) => {
        const target = draft.users.find((u) => u.id === userId);
        if (!target) throw new AppError("USER_NOT_FOUND", "User not found", 404);
        if (target.adminRole === "SUPER_ADMIN" && actor.adminRole !== "SUPER_ADMIN") {
          throw new AppError(
            "INSUFFICIENT_ADMIN_ROLE",
            "Only SUPER_ADMIN can modify another SUPER_ADMIN",
            403
          );
        }

        const beforeState = { accountStatus: target.accountStatus };
        target.accountStatus = body.accountStatus;

        if (body.accountStatus === "SUSPENDED") {
          for (const s of draft.sessions) {
            if (s.userId === target.id && !s.revokedAt) {
              s.revokedAt = new Date().toISOString();
            }
          }
        }

        draft.auditLogs.unshift({
          id: nextId("aud"),
          actorUserId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.adminRole!,
          action: `USER_STATUS_${body.accountStatus}`,
          entityType: "User",
          entityId: target.id,
          beforeState,
          afterState: { accountStatus: target.accountStatus },
          ipAddress: req.ip ?? "127.0.0.1",
          reason: body.reason,
          createdAt: new Date().toISOString()
        });

        return target;
      });

      sendSuccess(req, res, {
        user: { id: updated.id, accountStatus: updated.accountStatus }
      });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  "/users/:userId/admin-role",
  requireAdminRole("SUPER_ADMIN"),
  (req, res, next) => {
    try {
      const { userId } = req.params;
      const body = UpdateUserAdminRoleSchema.parse(req.body);
      const actor = req.authUser!;

      if (userId === actor.id && body.adminRole !== "SUPER_ADMIN") {
        throw new AppError(
          "CANNOT_DEMOTE_SELF",
          "You cannot remove SUPER_ADMIN from your own active session",
          400
        );
      }

      const updated = db.transact((draft) => {
        const target = draft.users.find((u) => u.id === userId);
        if (!target) throw new AppError("USER_NOT_FOUND", "User not found", 404);
        const beforeState: { adminRole: AdminRole | null; adminActive: boolean } = {
          adminRole: target.adminRole,
          adminActive: target.adminActive
        };
        target.adminRole = body.adminRole;
        target.adminActive = body.adminRole !== null;

        draft.auditLogs.unshift({
          id: nextId("aud"),
          actorUserId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.adminRole!,
          action: "USER_ADMIN_ROLE_UPDATED",
          entityType: "AdminUser",
          entityId: target.id,
          beforeState,
          afterState: { adminRole: target.adminRole, adminActive: target.adminActive },
          ipAddress: req.ip ?? "127.0.0.1",
          reason: body.reason,
          createdAt: new Date().toISOString()
        });

        return target;
      });

      sendSuccess(req, res, {
        user: { id: updated.id, adminRole: updated.adminRole, adminActive: updated.adminActive }
      });
    } catch (err) {
      next(err);
    }
  }
);

// --- Squad Governance ---
adminRouter.get("/squads", requireAdminRole("SUPER_ADMIN", "ADMIN"), (req, res) => {
  const squads = db.read().squads.map((sq) => ({
    id: sq.id,
    name: sq.name,
    description: sq.description,
    privacy: sq.privacy,
    status: sq.status,
    inviteToken: sq.inviteToken,
    membersCount: sq.members.length,
    maxMembers: sq.maxMembers,
    createdAt: sq.createdAt
  }));
  sendSuccess(req, res, { squads });
});

adminRouter.patch(
  "/squads/:squadId/status",
  requireAdminRole("SUPER_ADMIN", "ADMIN"),
  (req, res, next) => {
    try {
      const { squadId } = req.params;
      const body = UpdateSquadStatusSchema.parse(req.body);
      const actor = req.authUser!;

      const sq = db.transact((draft) => {
        const target = draft.squads.find((s) => s.id === squadId);
        if (!target) throw new AppError("SQUAD_NOT_FOUND", "Squad not found", 404);
        const beforeState = { status: target.status };
        target.status = body.status;

        draft.auditLogs.unshift({
          id: nextId("aud"),
          actorUserId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.adminRole!,
          action: `SQUAD_STATUS_${body.status}`,
          entityType: "Squad",
          entityId: target.id,
          beforeState,
          afterState: { status: target.status },
          ipAddress: req.ip ?? "127.0.0.1",
          reason: body.reason,
          createdAt: new Date().toISOString()
        });
        return target;
      });

      sendSuccess(req, res, { squad: { id: sq.id, status: sq.status } });
    } catch (err) {
      next(err);
    }
  }
);

// --- Versioned Scoring Rule Configurator ---
adminRouter.get(
  "/scoring-rules",
  requireAdminRole("SUPER_ADMIN", "ADMIN", "MODERATOR"),
  (req, res) => {
    const versions = db.read().scoringRuleVersions;
    sendSuccess(req, res, {
      activeVersion: versions[versions.length - 1]!,
      history: [...versions].reverse()
    });
  }
);

adminRouter.post("/scoring-rules", requireAdminRole("SUPER_ADMIN"), (req, res, next) => {
  try {
    const body = PublishScoringRuleSchema.parse(req.body);
    const actor = req.authUser!;
    const current = db.getActiveScoringVersion();

    const candidateConfig = ScoringRulesConfigSchema.parse({
      ...current.rulesConfig,
      dailyXpCap: body.dailyXpCap,
      minActiveDayXp: body.minActiveDayXp,
      distanceScalingMode: body.distanceScalingMode ?? current.rulesConfig.distanceScalingMode,
      weeklyBonusMode: body.weeklyBonusMode ?? current.rulesConfig.weeklyBonusMode
    });

    const createdVersion = db.transact((draft) => {
      const nextVerNumber = current.versionNumber + 1;
      const entry = {
        versionNumber: nextVerNumber,
        rulesConfig: candidateConfig,
        changeReason: body.changeReason,
        createdByEmail: actor.email,
        createdAt: new Date().toISOString()
      };
      draft.scoringRuleVersions.push(entry);

      draft.auditLogs.unshift({
        id: nextId("aud"),
        actorUserId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.adminRole!,
        action: "SCORING_RULE_PUBLISHED",
        entityType: "ScoringRuleVersion",
        entityId: `v${nextVerNumber}`,
        beforeState: {
          versionNumber: current.versionNumber,
          dailyXpCap: current.rulesConfig.dailyXpCap,
          minActiveDayXp: current.rulesConfig.minActiveDayXp
        },
        afterState: {
          versionNumber: nextVerNumber,
          dailyXpCap: candidateConfig.dailyXpCap,
          minActiveDayXp: candidateConfig.minActiveDayXp,
          distanceScalingMode: candidateConfig.distanceScalingMode
        },
        ipAddress: req.ip ?? "127.0.0.1",
        reason: body.changeReason,
        createdAt: new Date().toISOString()
      });

      return entry;
    });

    sendSuccess(req, res, { version: createdVersion }, 201);
  } catch (err) {
    next(err);
  }
});

// --- Immutable Audit Logs & Platform Config ---
adminRouter.get(
  "/audit-logs",
  requireAdminRole("SUPER_ADMIN", "ADMIN", "MODERATOR"),
  (req, res) => {
    sendSuccess(req, res, {
      auditLogs: db.read().auditLogs
    });
  }
);

adminRouter.get("/config", requireAdminRole("SUPER_ADMIN", "ADMIN"), (req, res) => {
  sendSuccess(req, res, {
    settings: db.read().platformSettings
  });
});

adminRouter.patch("/config", requireAdminRole("SUPER_ADMIN", "ADMIN"), (req, res, next) => {
  try {
    const patch = PlatformSettingsPatchSchema.parse(req.body);
    const actor = req.authUser!;

    const updated = db.transact((draft) => {
      const beforeState = { ...draft.platformSettings };
      if (patch.maintenanceMode !== undefined) {
        draft.platformSettings.maintenanceMode = patch.maintenanceMode;
      }
      if (patch.allowPublicRegistration !== undefined) {
        draft.platformSettings.allowPublicRegistration = patch.allowPublicRegistration;
      }
      if (patch.announcementBanner !== undefined) {
        draft.platformSettings.announcementBanner = patch.announcementBanner;
      }
      if (patch.suspiciousActivityHoldThreshold !== undefined) {
        draft.platformSettings.suspiciousActivityHoldThreshold =
          patch.suspiciousActivityHoldThreshold;
      }

      draft.auditLogs.unshift({
        id: nextId("aud"),
        actorUserId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.adminRole!,
        action: "PLATFORM_CONFIG_UPDATED",
        entityType: "PlatformConfig",
        entityId: "platform.settings",
        beforeState,
        afterState: { ...draft.platformSettings },
        ipAddress: req.ip ?? "127.0.0.1",
        reason: patch.reason,
        createdAt: new Date().toISOString()
      });

      return draft.platformSettings;
    });

    sendSuccess(req, res, { settings: updated });
  } catch (err) {
    next(err);
  }
});
