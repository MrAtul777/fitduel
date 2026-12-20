import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { db } from "../src/store/database.js";

describe("FitDuel Production Auth, RBAC Isolation, XP Ledger & Anti-Cheat Governance", () => {
  const app = createApp();

  beforeEach(() => {
    db.resetToSeed();
  });

  it("blocks unauthenticated access to /api/v1/bootstrap and allows authenticated athlete access", async () => {
    const unauth = await request(app).get("/api/v1/bootstrap");
    expect(unauth.status).toBe(401);
    expect(unauth.body.error.code).toBe("AUTH_REQUIRED");

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "aarav@fitduel.app", password: "fitduel-consistency" });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.accessToken as string;
    expect(token).toBeTruthy();

    const boot = await request(app)
      .get("/api/v1/bootstrap")
      .set("Authorization", `Bearer ${token}`);
    expect(boot.status).toBe(200);
    expect(boot.body.data.user.username).toBe("aarav_moves");
    expect(boot.body.data.computedSummary.activeDaysThisWeek).toBe(4);
    expect(boot.body.data.computedSummary.athleteRank.current.tier).toBeTruthy();
    expect(Array.isArray(boot.body.data.badges)).toBe(true);
    expect(boot.body.data.badges.length).toBeGreaterThanOrEqual(16);
  });

  it("strictly blocks athlete accounts and user tokens from accessing /api/v1/admin/*", async () => {
    // Athlete credentials rejected at Admin login gate
    const adminLoginAttempt = await request(app)
      .post("/api/v1/admin/auth/login")
      .send({ email: "aarav@fitduel.app", password: "fitduel-consistency" });
    expect(adminLoginAttempt.status).toBe(403);
    expect(adminLoginAttempt.body.error.code).toBe("FORBIDDEN_ADMIN_ACCESS");

    // Athlete USER-scoped JWT rejected on admin routes
    const athleteLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "aarav@fitduel.app", password: "fitduel-consistency" });
    const userToken = athleteLogin.body.data.accessToken as string;

    const overviewAttempt = await request(app)
      .get("/api/v1/admin/overview")
      .set("Authorization", `Bearer ${userToken}`);
    expect(overviewAttempt.status).toBe(403);
    expect(overviewAttempt.body.error.code).toBe("FORBIDDEN_ADMIN_SCOPE");
  });

  it("holds suspicious workouts via anti-cheat, releases XP upon Admin approval, and records AuditLog", async () => {
    const athleteLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "aarav@fitduel.app", password: "fitduel-consistency" });
    const userToken = athleteLogin.body.data.accessToken as string;

    // Unrealistic pace: 20 km in 30 minutes (1.5 min/km < 2.4 min/km world-record threshold)
    const suspicious = await request(app)
      .post("/api/v1/activities")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        category: "RUNNING",
        title: "Impossible Sprint 20K",
        localDate: "2026-12-16",
        durationSeconds: 1800,
        distanceMeters: 20000
      });
    expect(suspicious.status).toBe(201);
    expect(suspicious.body.data.flaggedForReview).toBe(true);
    expect(suspicious.body.data.awardedXp).toBe(0);
    const createdActivityId = suspicious.body.data.activity.id as string;

    // Authenticate as SUPER_ADMIN
    const adminLogin = await request(app)
      .post("/api/v1/admin/auth/login")
      .send({ email: env.INITIAL_ADMIN_EMAIL, password: env.INITIAL_ADMIN_PASSWORD });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.data.accessToken as string;

    const modQueue = await request(app)
      .get("/api/v1/admin/moderation")
      .set("Authorization", `Bearer ${adminToken}`);
    const matchingFlag = (
      modQueue.body.data.flags as Array<{ id: string; activityId: string | null }>
    ).find((f) => f.activityId === createdActivityId);
    expect(matchingFlag).toBeDefined();

    // Approve flag -> releases XP into athlete's daily bucket
    const resolveRes = await request(app)
      .post(`/api/v1/admin/moderation/${matchingFlag!.id}/resolve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ decision: "APPROVED", reason: "Verified GPS sensor glitch correction" });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.flag.status).toBe("APPROVED");

    // Publish ScoringRuleVersion v2 and verify AuditLog trail
    const publishRes = await request(app)
      .post("/api/v1/admin/scoring-rules")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        dailyXpCap: 120,
        minActiveDayXp: 12,
        changeReason: "Holiday consistency boost"
      });
    expect(publishRes.status).toBe(201);
    expect(publishRes.body.data.version.versionNumber).toBe(2);

    const auditRes = await request(app)
      .get("/api/v1/admin/audit-logs")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(auditRes.status).toBe(200);
    const actions = (auditRes.body.data.auditLogs as Array<{ action: string }>).map(
      (a) => a.action
    );
    expect(actions).toContain("SCORING_RULE_PUBLISHED");
    expect(actions).toContain("MODERATION_FLAG_APPROVED");
  });
});
