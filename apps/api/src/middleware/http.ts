import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import type { ApiErrorEnvelope, ApiSuccessEnvelope } from "@fitduel/shared";

declare global {
  namespace Express {
    interface Request {
      requestId: string;
    }
  }
}

export function requestContextMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header("x-request-id");
  req.requestId = incoming && incoming.length <= 64 ? incoming : `req_${crypto.randomUUID()}`;
  res.setHeader("x-request-id", req.requestId);
  next();
}

export function sendSuccess<T>(req: Request, res: Response, data: T, statusCode = 200): void {
  const payload: ApiSuccessEnvelope<T> = {
    success: true,
    data,
    meta: {
      requestId: req.requestId,
      timestamp: new Date().toISOString()
    }
  };
  res.status(statusCode).json(payload);
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(code: string, message: string, statusCode = 400) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  const payload: ApiErrorEnvelope = {
    success: false,
    error: {
      code: "ROUTE_NOT_FOUND",
      message: `Endpoint ${req.method} ${req.originalUrl} does not exist`
    },
    meta: {
      requestId: req.requestId,
      timestamp: new Date().toISOString()
    }
  };
  res.status(404).json(payload);
}

export function globalErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    const payload: ApiErrorEnvelope = {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: err.issues.map((issue) => ({
          field: issue.path.join("."),
          issue: issue.message
        }))
      },
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString()
      }
    };
    res.status(400).json(payload);
    return;
  }

  if (err instanceof AppError) {
    const payload: ApiErrorEnvelope = {
      success: false,
      error: {
        code: err.code,
        message: err.message
      },
      meta: {
        requestId: req.requestId,
        timestamp: new Date().toISOString()
      }
    };
    res.status(err.statusCode).json(payload);
    return;
  }

  const payload: ApiErrorEnvelope = {
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected server error occurred"
    },
    meta: {
      requestId: req.requestId,
      timestamp: new Date().toISOString()
    }
  };
  res.status(500).json(payload);
}
