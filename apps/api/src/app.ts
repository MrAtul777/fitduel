import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { ACTIVITY_CATEGORIES, DEFAULT_SCORING_RULES_V1 } from "@fitduel/shared";
import { env } from "./config/env.js";
import { openApiSpec } from "./config/openapi.js";
import { checkPostgresConnection } from "./lib/prisma.js";
import { csrfProtectionMiddleware } from "./middleware/csrf.js";
import {
  globalErrorHandler,
  notFoundHandler,
  requestContextMiddleware,
  sendSuccess
} from "./middleware/http.js";
import { requestLoggingMiddleware } from "./middleware/logger.js";
import { db } from "./store/database.js";
import { authRouter } from "./routes/auth.routes.js";
import { appRouter } from "./routes/app.routes.js";
import { adminRouter } from "./routes/admin.routes.js";

export function createApp(): Express {
  const app = express();
  const allowedOrigins = env.CORS_ALLOWED_ORIGINS.split(",").map((item) => item.trim());

  app.disable("x-powered-by");
  app.use(requestContextMiddleware);
  app.use(requestLoggingMiddleware);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"]
        }
      },
      frameguard: { action: "deny" },
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
      }
    })
  );

  app.use((_req, res, next) => {
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
    );
    next();
  });

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
      exposedHeaders: ["x-csrf-token", "x-request-id"]
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(csrfProtectionMiddleware);

  if (env.NODE_ENV !== "test") {
    app.use(
      "/api/v1/auth",
      rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 60,
        standardHeaders: "draft-7",
        legacyHeaders: false
      })
    );
    app.use(
      "/api/v1/admin/auth",
      rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 30,
        standardHeaders: "draft-7",
        legacyHeaders: false
      })
    );
    app.use(
      "/api",
      rateLimit({
        windowMs: 60 * 1000,
        limit: 240,
        standardHeaders: "draft-7",
        legacyHeaders: false
      })
    );
  }

  app.get("/api/docs.json", (_req, res) => {
    res.json(openApiSpec);
  });

  app.get("/api/docs", (_req, res) => {
    res
      .type("html")
      .send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${env.APP_NAME} API Documentation</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #090d16; color: #f8fafc; margin: 0; padding: 2rem; }
      a { color: #10b981; }
      pre { background: #111827; padding: 1rem; border-radius: 0.75rem; overflow-x: auto; border: 1px solid #1f2937; }
    </style>
  </head>
  <body>
    <h1>${env.APP_NAME} OpenAPI 3.1 Specification</h1>
    <p>Machine-readable JSON spec: <a href="/api/docs.json">/api/docs.json</a></p>
    <pre>${JSON.stringify(openApiSpec, null, 2)}</pre>
  </body>
</html>`);
  });

  app.get("/api/v1/csrf-token", (req, res) => {
    const csrfToken = res.getHeader("x-csrf-token");
    sendSuccess(req, res, { csrfToken: typeof csrfToken === "string" ? csrfToken : "" });
  });

  app.get("/api/v1/health", (req, res) => {
    const activeRule = db.getActiveScoringVersion();
    sendSuccess(req, res, {
      service: "@fitduel/api",
      status: "ok",
      environment: env.NODE_ENV,
      defaultTimezone: env.DEFAULT_TIMEZONE,
      supportedActivityCount: ACTIVITY_CATEGORIES.length,
      scoringSchemaVersion: DEFAULT_SCORING_RULES_V1.schemaVersion,
      activeScoringRuleVersion: activeRule.versionNumber
    });
  });

  app.get("/api/v1/health/ready", async (req, res) => {
    const state = db.read();
    const pgStatus = await checkPostgresConnection();
    sendSuccess(req, res, {
      ready: true,
      postgresConnected: pgStatus.connected,
      storageEngine:
        pgStatus.connected && db.isPostgresBacked()
          ? "supabase_postgresql"
          : pgStatus.connected
            ? "postgresql"
            : "persistent_json_fallback",
      supabaseSchema: "fitduel",
      usersLoaded: state.users.length,
      activeRuleVersion: db.getActiveScoringVersion().versionNumber,
      maintenanceMode: state.platformSettings.maintenanceMode
    });
  });

  app.get("/api/v1/scoring/rules/default", (req, res) => {
    sendSuccess(req, res, DEFAULT_SCORING_RULES_V1);
  });

  app.get("/api/v1/scoring/rules/active", (req, res) => {
    const active = db.getActiveScoringVersion();
    sendSuccess(req, res, {
      versionNumber: active.versionNumber,
      rulesConfig: active.rulesConfig,
      effectiveFrom: active.createdAt
    });
  });

  app.get("/api/v1/platform/status", (req, res) => {
    const settings = db.read().platformSettings;
    sendSuccess(req, res, {
      maintenanceMode: settings.maintenanceMode,
      allowPublicRegistration: settings.allowPublicRegistration,
      announcementBanner: settings.announcementBanner
    });
  });

  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/admin", adminRouter);
  app.use("/api/v1", appRouter);

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
