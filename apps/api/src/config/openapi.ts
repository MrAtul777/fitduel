export const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "FitDuel REST API",
    version: "1.0.0",
    description:
      "Multi-Activity Social Fitness & Consistency Platform API (/api/v1). Supports Web PWA, Admin Console, and future native mobile applications."
  },
  servers: [{ url: "/api/v1", description: "Version 1 REST API" }],
  paths: {
    "/health": {
      get: {
        summary: "Service liveness and scoring configuration readiness",
        tags: ["System"],
        responses: {
          "200": {
            description: "API is healthy"
          }
        }
      }
    },
    "/scoring/rules/default": {
      get: {
        summary: "Inspect active versioned XP scoring configuration schema (read-only)",
        tags: ["Scoring"],
        responses: {
          "200": {
            description: "Active XP scoring configuration"
          }
        }
      }
    }
  }
} as const;
