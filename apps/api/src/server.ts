import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { disconnectPrisma } from "./lib/prisma.js";
import { structuredLog } from "./middleware/logger.js";
import { db } from "./store/database.js";

let shuttingDown = false;
const app = createApp();

const server = app.listen(env.API_PORT, () => {
  structuredLog("info", "server_started", {
    port: env.API_PORT,
    healthUrl: `http://localhost:${env.API_PORT}/api/v1/health`
  });

  void db.initFromPostgres().then((pgActive) => {
    structuredLog("info", "storage_engine_ready", {
      storageEngine: pgActive ? "supabase_postgresql" : "persistent_json_fallback"
    });
  });
});

server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

async function gracefulShutdown(signal: string, exitCode = 0): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;

  structuredLog("info", "server_shutdown_initiated", { signal });

  const forceExitTimer = setTimeout(() => {
    structuredLog("error", "server_shutdown_forced_timeout", { signal, timeoutMs: 10000 });
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  server.closeIdleConnections?.();

  server.close(async (closeErr) => {
    if (closeErr) {
      structuredLog("error", "server_close_error", { message: closeErr.message });
    }
    await db.waitForPendingSync();
    await disconnectPrisma();
    structuredLog("info", "server_shutdown_complete", { signal });
    process.exit(closeErr ? 1 : exitCode);
  });
}

process.on("SIGINT", () => void gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => void gracefulShutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  structuredLog("error", "unhandled_promise_rejection", {
    reason: reason instanceof Error ? reason.message : String(reason)
  });
});

process.on("uncaughtException", (err) => {
  structuredLog("error", "uncaught_exception", {
    message: err.message,
    stack: err.stack
  });
  void gracefulShutdown("uncaughtException", 1);
});
