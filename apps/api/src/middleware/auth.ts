import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "./http.js";
import { type AdminRole, db, hashOpaqueToken, nextId, type StoredUser } from "../store/database.js";

export const USER_ACCESS_COOKIE = "fitduel_user_at";
export const USER_REFRESH_COOKIE = "fitduel_user_rt";
export const ADMIN_ACCESS_COOKIE = "fitduel_admin_at";
export const ADMIN_REFRESH_COOKIE = "fitduel_admin_rt";

export interface JwtClaims {
  sub: string;
  scope: "USER" | "ADMIN";
  role?: AdminRole;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: StoredUser;
      adminRole?: AdminRole;
    }
  }
}

export function signAccessToken(payload: JwtClaims): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: payload.scope === "ADMIN" ? "8h" : "1h"
  });
}

export function issueSessionCookies(
  req: Request,
  res: Response,
  user: StoredUser,
  scope: "USER" | "ADMIN"
): { accessToken: string } {
  const claims: JwtClaims = {
    sub: user.id,
    scope,
    role: scope === "ADMIN" && user.adminRole ? user.adminRole : undefined
  };
  const accessToken = signAccessToken(claims);
  const rawRefresh = crypto.randomBytes(36).toString("hex");
  const refreshHash = hashOpaqueToken(rawRefresh);
  const ttlMs = scope === "ADMIN" ? 8 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;

  db.transact((draft) => {
    draft.sessions.push({
      id: nextId("sess"),
      userId: user.id,
      scope,
      refreshTokenHash: refreshHash,
      ipAddress: req.ip ?? "127.0.0.1",
      userAgent: req.header("user-agent") ?? "unknown",
      expiresAt: new Date(Date.now() + ttlMs).toISOString(),
      revokedAt: null,
      createdAt: new Date().toISOString()
    });
  });

  const accessCookie = scope === "ADMIN" ? ADMIN_ACCESS_COOKIE : USER_ACCESS_COOKIE;
  const refreshCookie = scope === "ADMIN" ? ADMIN_REFRESH_COOKIE : USER_REFRESH_COOKIE;
  const cookiePath = scope === "ADMIN" ? "/api/v1/admin" : "/";

  res.cookie(accessCookie, accessToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    path: cookiePath,
    maxAge: scope === "ADMIN" ? 8 * 60 * 60 * 1000 : 60 * 60 * 1000
  });

  res.cookie(refreshCookie, rawRefresh, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    path: cookiePath,
    maxAge: ttlMs
  });

  return { accessToken };
}

export function clearSessionCookies(res: Response, scope: "USER" | "ADMIN"): void {
  const accessCookie = scope === "ADMIN" ? ADMIN_ACCESS_COOKIE : USER_ACCESS_COOKIE;
  const refreshCookie = scope === "ADMIN" ? ADMIN_REFRESH_COOKIE : USER_REFRESH_COOKIE;
  const cookiePath = scope === "ADMIN" ? "/api/v1/admin" : "/";
  res.clearCookie(accessCookie, { path: cookiePath });
  res.clearCookie(refreshCookie, { path: cookiePath });
}

function extractToken(req: Request, scope: "USER" | "ADMIN"): string | null {
  const authHeader = req.header("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookieName = scope === "ADMIN" ? ADMIN_ACCESS_COOKIE : USER_ACCESS_COOKIE;
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  return cookies?.[cookieName] ?? null;
}

export function requireUserAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req, "USER");
  if (!token) {
    next(new AppError("AUTH_REQUIRED", "Authentication is required to access this resource", 401));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtClaims;
    if (decoded.scope !== "USER") {
      next(new AppError("INVALID_TOKEN_SCOPE", "Invalid session scope for athlete API", 401));
      return;
    }
    const user = db.read().users.find((u) => u.id === decoded.sub);
    if (!user) {
      next(new AppError("USER_NOT_FOUND", "Authenticated user no longer exists", 401));
      return;
    }
    if (user.accountStatus !== "ACTIVE") {
      next(
        new AppError(
          "ACCOUNT_SUSPENDED",
          "Your account has been suspended by platform moderation",
          403
        )
      );
      return;
    }
    req.authUser = user;
    next();
  } catch {
    next(new AppError("TOKEN_EXPIRED_OR_INVALID", "Session expired or invalid token", 401));
  }
}

export function requireAdminRole(...allowedRoles: AdminRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const token = extractToken(req, "ADMIN");
    if (!token) {
      next(new AppError("ADMIN_AUTH_REQUIRED", "Admin authentication required", 401));
      return;
    }

    try {
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtClaims;
      if (decoded.scope !== "ADMIN") {
        next(new AppError("FORBIDDEN_ADMIN_SCOPE", "User token cannot access Admin API", 403));
        return;
      }
      const user = db.read().users.find((u) => u.id === decoded.sub);
      if (!user || user.accountStatus !== "ACTIVE" || !user.adminActive || !user.adminRole) {
        next(new AppError("ADMIN_REVOKED", "Admin privileges are not active on this account", 403));
        return;
      }
      if (allowedRoles.length > 0 && !allowedRoles.includes(user.adminRole)) {
        next(
          new AppError(
            "INSUFFICIENT_ADMIN_ROLE",
            `Role ${user.adminRole} lacks permission (requires: ${allowedRoles.join(", ")})`,
            403
          )
        );
        return;
      }
      req.authUser = user;
      req.adminRole = user.adminRole;
      next();
    } catch {
      next(new AppError("ADMIN_SESSION_INVALID", "Admin session expired or invalid", 401));
    }
  };
}
