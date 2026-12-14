import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

describe("FitDuel API Phase 1 Foundation", () => {
  const app = createApp();

  it("returns standard envelope from GET /api/v1/health", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
    expect(res.body.data.defaultTimezone).toBe("Asia/Kolkata");
    expect(res.body.data.supportedActivityCount).toBe(11);
    expect(res.body.meta.requestId).toMatch(/^req_/);
  });

  it("exposes data-driven versioned XP configuration at GET /api/v1/scoring/rules/default", async () => {
    const res = await request(app).get("/api/v1/scoring/rules/default");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.dailyXpCap).toBe(100);
    expect(res.body.data.weeklyConsistencyBonuses).toHaveLength(3);
  });

  it("returns standard error envelope for unknown routes", async () => {
    const res = await request(app).get("/api/v1/nonexistent");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("ROUTE_NOT_FOUND");
  });
});
