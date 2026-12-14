import dotenv from "dotenv";
import { z } from "zod";
import { DEFAULT_TIMEZONE } from "@fitduel/shared";

dotenv.config({ path: "../../.env" });
dotenv.config();

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "staging", "production"]).default("development"),
  APP_NAME: z.string().default("FitDuel"),
  API_PORT: z.coerce.number().int().positive().default(4000),
  DEFAULT_TIMEZONE: z.string().default(DEFAULT_TIMEZONE),
  CORS_ALLOWED_ORIGINS: z.string().default("http://localhost:3000"),
  DATABASE_URL: z
    .string()
    .default("postgresql://fitduel:fitduel_dev_password@localhost:5432/fitduel_dev?schema=public")
});

export const env = EnvSchema.parse(process.env);
