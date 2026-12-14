import { createApp } from "./app.js";
import { env } from "./config/env.js";

const app = createApp();

const server = app.listen(env.API_PORT, () => {
  console.log(`[${env.APP_NAME} API] Listening on http://localhost:${env.API_PORT}/api/v1/health`);
});

function shutdown(signal: string) {
  console.log(`[${env.APP_NAME} API] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
