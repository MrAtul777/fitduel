import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";
import { DEFAULT_TIMEZONE } from "@fitduel/shared";

const __envDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__envDir, "../../../../.env") });
dotenv.config({ path: "../../.env" });
dotenv.config();

const INSECURE_PLACEHOLDERS = [
  "replace-with-64-byte-hex-access-secret-in-production",
  "replace-with-64-byte-hex-refresh-secret-in-production",
  "replace-with-32-byte-hex-csrf-secret",
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  "FitDuelAdmin!2026"
];

function containsPlaceholder(val: string): boolean {
  const lower = val.toLowerCase();
  return (
    lower.includes("replace-with-") ||
    INSECURE_PLACEHOLDERS.some((p) => p.toLowerCase() === lower)
  );
}

export const EnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "staging", "production"]).default("development"),
    APP_NAME: z.string().default("FitDuel"),
    API_PORT: z.coerce.number().int().positive().default(4000),
    DEFAULT_TIMEZONE: z.string().default(DEFAULT_TIMEZONE),
    CORS_ALLOWED_ORIGINS: z
      .string()
      .default("http://localhost:3000,http://localhost:3001,http://localhost:3002"),
    DATABASE_URL: z
      .string()
      .default("postgresql://fitduel:fitduel_dev_password@localhost:5432/fitduel_dev?schema=public"),
    DIRECT_DATABASE_URL: z
      .string()
      .default("postgresql://fitduel:fitduel_dev_password@localhost:5432/fitduel_dev?schema=public"),
    JWT_ACCESS_SECRET: z
      .string()
      .min(16)
      .default("replace-with-64-byte-hex-access-secret-in-production"),
    JWT_REFRESH_SECRET: z
      .string()
      .min(16)
      .default("replace-with-64-byte-hex-refresh-secret-in-production"),
    CSRF_SECRET: z
      .string()
      .min(16)
      .default("replace-with-32-byte-hex-csrf-secret"),
    COOKIE_SECURE: z
      .string()
      .default("false")
      .transform((v) => v === "true"),
    BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
    SUSPICIOUS_ACTIVITY_HOLD_THRESHOLD: z.coerce.number().int().min(20).max(100).default(75),
    INITIAL_ADMIN_EMAIL: z.string().email().default("admin@fitduel.app"),
    INITIAL_ADMIN_PASSWORD: z.string().min(8).default("FitDuelAdmin!2026"),
    TOKEN_ENCRYPTION_KEY: z
      .string()
      .min(32)
      .default("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef")
  })
  .superRefine((cfg, ctx) => {
    const isProdLike = cfg.NODE_ENV === "production" || cfg.NODE_ENV === "staging";
    if (!isProdLike) return;

    if (cfg.JWT_ACCESS_SECRET.length < 32 || containsPlaceholder(cfg.JWT_ACCESS_SECRET)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["JWT_ACCESS_SECRET"],
        message: "Production/staging requires a unique >=32-char JWT_ACCESS_SECRET"
      });
    }
    if (cfg.JWT_REFRESH_SECRET.length < 32 || containsPlaceholder(cfg.JWT_REFRESH_SECRET)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["JWT_REFRESH_SECRET"],
        message: "Production/staging requires a unique >=32-char JWT_REFRESH_SECRET"
      });
    }
    if (cfg.CSRF_SECRET.length < 32 || containsPlaceholder(cfg.CSRF_SECRET)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["CSRF_SECRET"],
        message: "Production/staging requires a unique >=32-char CSRF_SECRET"
      });
    }
    if (cfg.TOKEN_ENCRYPTION_KEY.length < 64 || containsPlaceholder(cfg.TOKEN_ENCRYPTION_KEY)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["TOKEN_ENCRYPTION_KEY"],
        message: "Production/staging requires a unique 64-hex-char (32-byte) TOKEN_ENCRYPTION_KEY"
      });
    }
    if (containsPlaceholder(cfg.INITIAL_ADMIN_PASSWORD)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["INITIAL_ADMIN_PASSWORD"],
        message: "Default INITIAL_ADMIN_PASSWORD is forbidden in production/staging"
      });
    }
    if (!cfg.COOKIE_SECURE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["COOKIE_SECURE"],
        message: "COOKIE_SECURE must be true in production/staging"
      });
    }
    const origins = cfg.CORS_ALLOWED_ORIGINS.split(",").map((s) => s.trim());
    if (origins.some((o) => o === "*" || o.includes("localhost"))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["CORS_ALLOWED_ORIGINS"],
        message: "CORS_ALLOWED_ORIGINS cannot include '*' or 'localhost' in production/staging"
      });
    }
  });

export type AppEnv = z.infer<typeof EnvSchema>;

export function parseAppEnv(raw: Record<string, string | undefined>): AppEnv {
  return EnvSchema.parse(raw);
}

export const env = parseAppEnv(process.env);
