import { z } from "zod";
import { ACTIVITY_CATEGORIES, FITNESS_GOALS } from "../constants/domain.js";

export const RegisterInputSchema = z.object({
  email: z.string().trim().email().max(255),
  username: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/, "Username may only contain letters, numbers, and underscores"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Must include at least one uppercase letter")
    .regex(/[a-z]/, "Must include at least one lowercase letter")
    .regex(/[0-9]/, "Must include at least one number"),
  fullName: z.string().trim().min(2).max(100)
});

export const OnboardingPayloadSchema = z.object({
  personal: z.object({
    fullName: z.string().trim().min(2).max(100),
    username: z.string().trim().min(3).max(30),
    avatarUrl: z.string().url().optional().nullable(),
    dateOfBirth: z.string().optional().nullable(),
    gender: z.enum(["MALE", "FEMALE", "NON_BINARY", "PREFER_NOT_TO_SAY"]).optional().nullable(),
    country: z.string().trim().min(2).max(80),
    city: z.string().trim().min(1).max(80),
    preferredLanguage: z.string().trim().default("en"),
    timezone: z.string().trim().default("Asia/Kolkata")
  }),
  fitness: z.object({
    heightCm: z.number().min(80).max(260).optional().nullable(),
    weightKg: z.number().min(25).max(350).optional().nullable(),
    fitnessExperience: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
    fitnessLevel: z.enum(["STARTER", "MODERATE", "ATHLETIC"]),
    primaryGoal: z.enum(FITNESS_GOALS),
    preferredActivities: z.array(z.enum(ACTIVITY_CATEGORIES)).min(1)
  }),
  weeklyGoal: z.object({
    weeklyActiveDaysTarget: z.number().int().min(1).max(7)
  })
});

export const ExerciseSetInputSchema = z.object({
  setNumber: z.number().int().min(1).max(50),
  isWarmup: z.boolean().default(false),
  reps: z.number().int().min(0).max(500).optional().nullable(),
  weightKg: z.number().min(0).max(1000).optional().nullable(),
  durationSeconds: z.number().int().min(0).max(14400).optional().nullable(),
  rpe: z.number().min(1).max(10).optional().nullable()
});

export const ActivityExerciseInputSchema = z.object({
  exerciseCode: z.string().trim().min(1).max(80),
  exerciseName: z.string().trim().min(1).max(120),
  muscleGroup: z.string().trim().max(60).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  sets: z.array(ExerciseSetInputSchema).max(30).default([])
});

/**
 * Notice Rule 5 enforcement: `.strict()` rejects any client-submitted `xp` or `awardedXp`
 * fields so client payloads can never inject or override server XP calculations.
 */
export const CreateActivityInputSchema = z
  .object({
    category: z.enum(ACTIVITY_CATEGORIES),
    title: z.string().trim().min(2).max(140),
    description: z.string().trim().max(2000).optional().nullable(),
    utcStartAt: z.string().datetime(),
    durationSeconds: z.number().int().min(60).max(86400),
    distanceMeters: z.number().min(0).max(500000).optional().nullable(),
    lapsOrRounds: z.number().int().min(0).max(500).optional().nullable(),
    caloriesKcal: z.number().int().min(0).max(15000).optional().nullable(),
    sportSubType: z.string().trim().max(60).optional().nullable(),
    visibility: z.enum(["PUBLIC", "SQUADS_ONLY", "PRIVATE"]).default("SQUADS_ONLY"),
    imageUrls: z.array(z.string().url()).max(5).default([]),
    exercises: z.array(ActivityExerciseInputSchema).max(40).default([])
  })
  .strict();

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta: {
    requestId: string;
    timestamp: string;
    pagination?: {
      cursor?: string | null;
      nextCursor?: string | null;
      limit: number;
      total?: number;
    };
  };
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ field?: string; issue: string }>;
  };
  meta: {
    requestId: string;
    timestamp: string;
  };
}
