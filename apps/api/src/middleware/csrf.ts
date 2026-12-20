import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import {
  ADMIN_ACCESS_COOKIE,
  ADMIN_REFRESH_COOKIE,
  USER_ACCESS_COOKIE,
  USER_REFRESH_COOKIE
} from "./auth.js";
import { AppError } from "./http.js";

export const CSRF_COOKIE_NAME = "fitduel_csrf";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const AUTH_BOOTSTRAP_EXEMPT_PATHS = new Set([
  "/api/v1/auth/login",
  "/api/v1/auth/demo-login",
  "/api/v1/auth/register",
  "/api/v1/auth/forgot-password",
  "/api/v1/admin/auth/login"
]);

function signNonce(nonce: string): string {
  return crypto.createHmac("sha256", env.CSRF_SECRET).update(nonce).digest("base64url");
}

export function generateSignedCsrfToken(): string {
  const nonce = crypto.randomBytes(24).toString("base64url");
  return `${nonce}.${signNonce(nonce)}`;
}

export function verifySignedCsrfToken(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  const expectedSig = signNonce(parts[0]);
  const actualBuf = Buffer.from(parts[1], "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function timingSafeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function csrfProtectionMiddleware(req: Request, res: Response, next: NextFunction): void {
  const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
  let csrfCookie = cookies[CSRF_COOKIE_NAME];

  if (!csrfCookie || !verifySignedCsrfToken(csrfCookie)) {
    csrfCookie = generateSignedCsrfToken();
    res.cookie(CSRF_COOKIE_NAME, csrfCookie, {
      httpOnly: false,
      secure: env.COOKIE_SECURE,
      sameSite: "lax",
      path: "/",
      maxAge: 24 * 60 * 60 * 1000
    });
  }

  // Expose current CSRF token via header so cross-port / cross-subdomain frontends always stay synced
  res.setHeader("x-csrf-token", csrfCookie);

  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  // Explicit Bearer token requests are immune to browser automatic-cookie CSRF
  const authHeader = req.header("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    next();
    return;
  }

  // Validate Origin header whenever sent by browser on mutating requests
  const origin = req.header("origin");
  if (origin) {
    const allowedOrigins = env.CORS_ALLOWED_ORIGINS.split(",").map((s) => s.trim());
    if (!allowedOrigins.includes(origin)) {
      next(new AppError("CSRF_ORIGIN_FORBIDDEN", "Cross-origin mutation blocked by CSRF policy", 403));
      return;
    }
  }

  const cleanPath = req.path.replace(/\/+$/, "") || "/";
  if (AUTH_BOOTSTRAP_EXEMPT_PATHS.has(cleanPath)) {
    next();
    return;
  }

  const hasSessionCookie = Boolean(
    cookies[USER_ACCESS_COOKIE] ||
      cookies[USER_REFRESH_COOKIE] ||
      cookies[ADMIN_ACCESS_COOKIE] ||
      cookies[ADMIN_REFRESH_COOKIE]
  );

  // Enforce double-submit HMAC token whenever browser carries an active session cookie
  if (hasSessionCookie) {
    const headerToken = req.header("x-csrf-token");
    const existingCookieToken = cookies[CSRF_COOKIE_NAME];
    if (
      !headerToken ||
      !existingCookieToken ||
      !verifySignedCsrfToken(existingCookieToken) ||
      !timingSafeEquals(existingCookieToken, headerToken)
    ) {
      next(
        new AppError(
          "CSRF_TOKEN_INVALID",
          "Missing or invalid X-CSRF-Token header for cookie-authenticated mutation",
          403
        )
      );
      return;
    }
  }

  next();
}
