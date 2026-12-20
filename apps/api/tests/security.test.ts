import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { parseAppEnv } from "../src/config/env.js";
import { redactSensitiveFields } from "../src/middleware/logger.js";
import { db } from "../src/store/database.js";
import { decryptSecretAtRest, encryptSecretAtRest } from "../src/utils/crypto.js";

describe("FitDuel Production Security Hardening", () => {
  const app = createApp();

  beforeEach(() => {
    db.resetToSeed();
  });

  it("fails fast in production when placeholder secrets, insecure cookies, or localhost CORS are configured", () => {
    expect(() =>
      parseAppEnv({
        NODE_ENV: "production"
      })
    ).toThrow();

    const validProd = parseAppEnv({
      NODE_ENV: "production",
      CORS_ALLOWED_ORIGINS: "https://fitduel.app,https://admin.fitduel.app",
      DATABASE_URL: "postgresql://postgres:strongpass@db.example.supabase.co:6543/postgres",
      DIRECT_DATABASE_URL: "postgresql://postgres:strongpass@db.example.supabase.co:5432/postgres",
      JWT_ACCESS_SECRET: "a9f4c1e8b3d7061524389abcedf0123456789abcdef0123456789abcdef01234",
      JWT_REFRESH_SECRET: "b8e3d2c7a4f6150439287bcdfea1029384756abcdef0123456789abcdef56789",
      CSRF_SECRET: "c7d6e5f4a3b2918071625344abcdef9876543210fedcba",
      TOKEN_ENCRYPTION_KEY: "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210",
      COOKIE_SECURE: "true",
      INITIAL_ADMIN_EMAIL: "ops@fitduel.app",
      INITIAL_ADMIN_PASSWORD: "UniqueProdAdminPassword#2026!"
    });

    expect(validProd.NODE_ENV).toBe("production");
    expect(validProd.COOKIE_SECURE).toBe(true);
  });

  it("sets strict CSP, Frameguard, Referrer-Policy, Permissions-Policy, and hides X-Powered-By", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-frame-options"]).toBe("DENY");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(res.headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(res.headers["permissions-policy"]).toContain("geolocation=()");
    expect(res.headers["x-csrf-token"]).toBeTruthy();
  });

  it("enforces double-submit HMAC CSRF token and Origin checks on cookie-authenticated mutations", async () => {
    const agent = request.agent(app);

    // 1. Sign in via cookie session
    const loginRes = await agent
      .post("/api/v1/auth/login")
      .send({ email: "aarav@fitduel.app", password: "fitduel-consistency" });
    expect(loginRes.status).toBe(200);
    const csrfToken = loginRes.headers["x-csrf-token"] as string;
    expect(csrfToken).toBeTruthy();

    // 2. Cookie-authenticated POST without X-CSRF-Token is blocked
    const missingCsrf = await agent.post("/api/v1/activities").send({
      category: "WALKING",
      title: "Forged Walk",
      localDate: "2026-12-15",
      durationSeconds: 1800,
      distanceMeters: 2500
    });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe("CSRF_TOKEN_INVALID");

    // 3. Untrusted cross-site Origin header is blocked
    const badOrigin = await agent
      .post("/api/v1/activities")
      .set("Origin", "https://attacker.example")
      .set("X-CSRF-Token", csrfToken)
      .send({
        category: "WALKING",
        title: "Cross Origin Walk",
        localDate: "2026-12-15",
        durationSeconds: 1800,
        distanceMeters: 2500
      });
    expect(badOrigin.status).toBe(403);
    expect(badOrigin.body.error.code).toBe("CSRF_ORIGIN_FORBIDDEN");

    // 4. Legitimate cookie-authenticated POST with matching X-CSRF-Token succeeds
    const validMutation = await agent
      .post("/api/v1/activities")
      .set("Origin", "http://localhost:3001")
      .set("X-CSRF-Token", csrfToken)
      .send({
        category: "WALKING",
        title: "CSRF Verified Walk",
        localDate: "2026-12-15",
        durationSeconds: 1800,
        distanceMeters: 2500
      });
    expect(validMutation.status).toBe(201);
    expect(validMutation.body.data.awardedXp).toBeGreaterThan(0);
  });

  it("encrypts secrets with AES-256-GCM tamper detection and redacts PII/secrets from structured logs", () => {
    const encrypted = encryptSecretAtRest("strava_refresh_token_secret_xyz");
    expect(encrypted.startsWith("v1:")).toBe(true);
    expect(encrypted).not.toContain("strava_refresh_token_secret_xyz");
    expect(decryptSecretAtRest(encrypted)).toBe("strava_refresh_token_secret_xyz");

    // Tampering with ciphertext must fail GCM authentication tag check
    const tampered = `${encrypted.slice(0, -2)}AA`;
    expect(() => decryptSecretAtRest(tampered)).toThrow();

    const sanitized = redactSensitiveFields({
      email: "aarav@fitduel.app",
      password: "super-secret-password",
      nested: { accessToken: "jwt-value", normalField: 42 }
    }) as {
      email: string;
      password: string;
      nested: { accessToken: string; normalField: number };
    };
    expect(sanitized.email).toBe("aarav@fitduel.app");
    expect(sanitized.password).toBe("[REDACTED]");
    expect(sanitized.nested.accessToken).toBe("[REDACTED]");
    expect(sanitized.nested.normalField).toBe(42);
  });
});
