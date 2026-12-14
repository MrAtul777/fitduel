import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { ACTIVITY_CATEGORIES, DEFAULT_SCORING_RULES_V1 } from "@fitduel/shared";
import { env } from "./config/env.js";
import { openApiSpec } from "./config/openapi.js";
import {
  globalErrorHandler,
  notFoundHandler,
  requestContextMiddleware,
  sendSuccess
} from "./middleware/http.js";

export function createApp(): Express {
  const app = express();

  app.use(requestContextMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ALLOWED_ORIGINS.split(",").map((item) => item.trim()),
      credentials: true
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));

  if (env.NODE_ENV !== "test") {
    app.use(
      "/api",
      rateLimit({
        windowMs: 60 * 1000,
        limit: 180,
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

  app.get("/api/v1/health", (req, res) => {
    sendSuccess(req, res, {
      service: "@fitduel/api",
      status: "ok",
      environment: env.NODE_ENV,
      defaultTimezone: env.DEFAULT_TIMEZONE,
      supportedActivityCount: ACTIVITY_CATEGORIES.length,
      scoringSchemaVersion: DEFAULT_SCORING_RULES_V1.schemaVersion
    });
  });

  app.get("/api/v1/scoring/rules/default", (req, res) => {
    sendSuccess(req, res, DEFAULT_SCORING_RULES_V1);
  });

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
