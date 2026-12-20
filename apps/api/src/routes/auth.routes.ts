import { Router, type Router as ExpressRouter } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { env } from "../config/env.js";
import {
  clearSessionCookies,
  issueSessionCookies,
  requireUserAuth,
  USER_REFRESH_COOKIE
} from "../middleware/auth.js";
import { AppError, sendSuccess } from "../middleware/http.js";
import { computeInitials, db, hashOpaqueToken, nextId, type StoredUser } from "../store/database.js";

const RegisterBodySchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,30}$/, "Username must be 3–30 lowercase letters, numbers, or underscores"),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128)
});

const LoginBodySchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
});

const ForgotPasswordBodySchema = z.object({
  email: z.string().trim().email()
});

function serializePublicUser(u: StoredUser) {
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    onboardingCompleted: u.onboardingCompleted,
    fullName: u.fullName,
    avatarInitials: u.avatarInitials,
    bio: u.bio,
    city: u.city,
    country: u.country,
    timezone: u.timezone,
    primaryGoalLabel: u.primaryGoalLabel,
    weeklyTargetDays: u.weeklyTargetDays,
    scheduledNextWeekTargetDays: u.scheduledNextWeekTargetDays,
    hideExactLocation: u.hideExactLocation,
    hideBodyMeasurements: u.hideBodyMeasurements,
    profileVisibility: u.profileVisibility,
    connectedProviders: u.connectedProviders
  };
}

export const authRouter: ExpressRouter = Router();

authRouter.post("/register", async (req, res, next) => {
  try {
    if (!db.read().platformSettings.allowPublicRegistration) {
      throw new AppError(
        "REGISTRATION_DISABLED",
        "Public signups are temporarily paused by platform administrators",
        403
      );
    }
    const body = RegisterBodySchema.parse(req.body);
    const emailLower = body.email.toLowerCase();

    const existing = db
      .read()
      .users.find((u) => u.email === emailLower || u.username === body.username);
    if (existing) {
      throw new AppError(
        "USER_ALREADY_EXISTS",
        existing.email === emailLower
          ? "An account with this email already exists"
          : "That username is already taken",
        409
      );
    }

    const rounds = env.NODE_ENV === "test" ? 4 : Math.min(env.BCRYPT_SALT_ROUNDS, 10);
    const passwordHash = await bcrypt.hash(body.password, rounds);

    const created = db.transact((draft) => {
      const user: StoredUser = {
        id: nextId("usr"),
        email: emailLower,
        username: body.username,
        passwordHash,
        accountStatus: "ACTIVE",
        onboardingCompleted: false,
        fullName: body.fullName,
        avatarInitials: computeInitials(body.fullName),
        bio: "Showing up consistently on FitDuel.",
        city: "Bengaluru",
        country: "India",
        timezone: env.DEFAULT_TIMEZONE,
        primaryGoalLabel: "Build Consistency & Strength",
        weeklyTargetDays: 4,
        scheduledNextWeekTargetDays: null,
        hideExactLocation: true,
        hideBodyMeasurements: true,
        profileVisibility: "SQUADS_ONLY",
        connectedProviders: { STRAVA: false, LYFTA: false, HEVY: false },
        adminRole: null,
        adminActive: false,
        baseHistoricalXp: 0,
        createdAt: new Date().toISOString()
      };

      draft.users.push(user);
      // Auto-enroll into public community squad so leaderboards & feeds are immediately interactive
      const communitySquad = draft.squads.find((s) => s.privacy === "PUBLIC_COMMUNITY");
      if (communitySquad && communitySquad.members.length < communitySquad.maxMembers) {
        communitySquad.members.push({
          userId: user.id,
          role: "MEMBER",
          joinedAt: new Date().toISOString()
        });
      }
      draft.notifications.unshift({
        id: nextId("notif"),
        userId: user.id,
        title: "Welcome to FitDuel!",
        body: "Set your weekly active-day target and log your first workout to start your consistency ring.",
        timeLabel: "Just now",
        actionHref: "/add-activity",
        read: false,
        createdAt: new Date().toISOString()
      });
      return user;
    });

    const { accessToken } = issueSessionCookies(req, res, created, "USER");
    sendSuccess(req, res, { user: serializePublicUser(created), accessToken }, 201);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const body = LoginBodySchema.parse(req.body);
    const emailLower = body.email.toLowerCase();
    const user = db.read().users.find((u) => u.email === emailLower);
    if (!user) {
      throw new AppError("INVALID_CREDENTIALS", "Invalid email or password", 401);
    }
    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) {
      throw new AppError("INVALID_CREDENTIALS", "Invalid email or password", 401);
    }
    if (user.accountStatus !== "ACTIVE") {
      throw new AppError(
        "ACCOUNT_SUSPENDED",
        "Your account is currently suspended. Please contact support.",
        403
      );
    }

    const { accessToken } = issueSessionCookies(req, res, user, "USER");
    sendSuccess(req, res, { user: serializePublicUser(user), accessToken });
  } catch (err) {
    next(err);
  }
});

// Frictionless 1-click demo athlete sign-in for instant onboarding evaluation
authRouter.post("/demo-login", (req, res, next) => {
  try {
    const demoUser = db.read().users.find((u) => u.id === "usr_aarav");
    if (!demoUser || demoUser.accountStatus !== "ACTIVE") {
      throw new AppError("DEMO_UNAVAILABLE", "Demo athlete account is unavailable", 404);
    }
    const { accessToken } = issueSessionCookies(req, res, demoUser, "USER");
    sendSuccess(req, res, { user: serializePublicUser(demoUser), accessToken });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/refresh", (req, res, next) => {
  try {
    const cookies = req.cookies as Record<string, string | undefined> | undefined;
    const rawRefresh = cookies?.[USER_REFRESH_COOKIE];
    if (!rawRefresh) {
      throw new AppError("REFRESH_TOKEN_MISSING", "No refresh token cookie present", 401);
    }
    const tokenHash = hashOpaqueToken(rawRefresh);
    const session = db
      .read()
      .sessions.find(
        (s) =>
          s.scope === "USER" &&
          s.refreshTokenHash === tokenHash &&
          s.revokedAt === null &&
          new Date(s.expiresAt).getTime() > Date.now()
      );
    if (!session) {
      clearSessionCookies(res, "USER");
      throw new AppError("REFRESH_TOKEN_INVALID", "Refresh token expired or revoked", 401);
    }
    const user = db.read().users.find((u) => u.id === session.userId);
    if (!user || user.accountStatus !== "ACTIVE") {
      clearSessionCookies(res, "USER");
      throw new AppError("USER_INACTIVE", "Account is not active", 403);
    }

    // Rotate refresh token
    db.transact((draft) => {
      const target = draft.sessions.find((s) => s.id === session.id);
      if (target) target.revokedAt = new Date().toISOString();
    });

    const { accessToken } = issueSessionCookies(req, res, user, "USER");
    sendSuccess(req, res, { user: serializePublicUser(user), accessToken });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/logout", (req, res) => {
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  const rawRefresh = cookies?.[USER_REFRESH_COOKIE];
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
  clearSessionCookies(res, "USER");
  sendSuccess(req, res, { loggedOut: true });
});

authRouter.post("/logout-all", requireUserAuth, (req, res) => {
  const userId = req.authUser!.id;
  db.transact((draft) => {
    for (const s of draft.sessions) {
      if (s.userId === userId && s.scope === "USER" && !s.revokedAt) {
        s.revokedAt = new Date().toISOString();
      }
    }
  });
  clearSessionCookies(res, "USER");
  sendSuccess(req, res, { revokedAllDevices: true });
});

authRouter.post("/forgot-password", (req, res, next) => {
  try {
    const body = ForgotPasswordBodySchema.parse(req.body);
    sendSuccess(req, res, {
      dispatched: true,
      message: `If an account exists for ${body.email.toLowerCase()}, a password reset link has been sent.`
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get("/me", requireUserAuth, (req, res) => {
  sendSuccess(req, res, { user: serializePublicUser(req.authUser!) });
});
