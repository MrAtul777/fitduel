import { PrismaClient } from "@prisma/client";
import { env } from "../config/env.js";

const globalForPrisma = globalThis as unknown as {
  prismaClient?: PrismaClient;
};

export const prisma =
  globalForPrisma.prismaClient ??
  new PrismaClient({
    datasources: {
      db: {
        url: env.DATABASE_URL
      }
    },
    log: env.NODE_ENV === "development" ? ["error", "warn"] : ["error"]
  });

if (env.NODE_ENV !== "production") {
  globalForPrisma.prismaClient = prisma;
}

export async function checkPostgresConnection(timeoutMs = 5000): Promise<{
  connected: boolean;
  error?: string;
}> {
  if (env.NODE_ENV === "test") {
    return { connected: false, error: "Skipped live DB ping in unit/supertest mode" };
  }
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Postgres ping timed out")), timeoutMs)
      )
    ]);
    return { connected: true };
  } catch (err) {
    return {
      connected: false,
      error: err instanceof Error ? err.message : "Database unreachable"
    };
  }
}

export async function disconnectPrisma(): Promise<void> {
  try {
    await prisma.$disconnect();
  } catch {
    // ignore disconnect errors during shutdown
  }
}
