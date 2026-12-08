import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { connectDB } from "../db/mongoose.js";

export interface AuthenticatedOperator {
  id: string;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  operator?: AuthenticatedOperator;
}

/**
 * Constant-time string comparison to prevent timing side-channel attacks.
 */
function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    // Compare against dummy buffer of equal length to avoid leaking length early
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Zero-dependency security headers middleware (Helmet equivalent).
 */
export const securityHeadersMiddleware = (
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("X-DNS-Prefetch-Control", "off");
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }
  next();
};

/**
 * Zero-dependency sliding-window IP rate limiter.
 */
export const createRateLimiter = (
  maxRequests: number = 300,
  windowMs: number = 60_000
) => {
  const store = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const forwarded = req.headers["x-forwarded-for"];
    const ip =
      (Array.isArray(forwarded)
        ? forwarded[0]
        : typeof forwarded === "string"
        ? forwarded.split(",")[0]
        : req.ip || "unknown"
      )?.trim() || "unknown";

    // Periodic cleanup to avoid unbounded map growth in long-running processes
    if (store.size > 5000) {
      for (const [key, entry] of store.entries()) {
        if (entry.resetAt <= now) store.delete(key);
      }
    }

    const existing = store.get(ip);
    if (!existing || existing.resetAt <= now) {
      store.set(ip, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    existing.count += 1;
    if (existing.count > maxRequests) {
      const retryAfterSec = Math.ceil((existing.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(Math.max(1, retryAfterSec)));
      res.status(429).json({
        success: false,
        message: "Too many requests. Please wait a moment and try again.",
      });
      return;
    }

    next();
  };
};

/**
 * Server-to-server / API Authentication middleware.
 * Validates Authorization: Bearer <secret> or X-API-Key: <secret> against
 * process.env.BACKEND_API_SECRET (or fallback process.env.SECRET_CODE).
 * Fails closed with HTTP 503 if no secret is configured.
 */
export const requireApiAuth = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (req.method === "OPTIONS") {
    next();
    return;
  }

  const configuredSecret = (
    process.env.BACKEND_API_SECRET ||
    process.env.SECRET_CODE ||
    ""
  ).trim();

  if (!configuredSecret) {
    res.status(503).json({
      success: false,
      message:
        "Backend API authentication secret is not configured on the server.",
    });
    return;
  }

  const authHeader = req.headers.authorization;
  const apiKeyHeader = req.headers["x-api-key"];

  let providedToken = "";
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    providedToken = authHeader.slice(7).trim();
  } else if (typeof apiKeyHeader === "string") {
    providedToken = apiKeyHeader.trim();
  }

  if (!providedToken || !timingSafeCompare(providedToken, configuredSecret)) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: valid API credentials are required.",
    });
    return;
  }

  const rawOpId = req.headers["x-operator-id"];
  const rawOpName = req.headers["x-operator-name"];
  const operatorId =
    typeof rawOpId === "string" && rawOpId.trim()
      ? rawOpId.trim().slice(0, 64)
      : "SYSTEM-PORTAL";
  const operatorName =
    typeof rawOpName === "string" && rawOpName.trim()
      ? rawOpName.trim().slice(0, 100)
      : "Portal Administrator";

  req.operator = { id: operatorId, name: operatorName };
  next();
};

/**
 * Global serverless-safe MongoDB connection guard.
 * Guarantees every API route has an active connection even on warm Vercel containers.
 */
export const ensureDbConnection = async (
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Global JSON 404 handler.
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Global JSON error handler — prevents leaking stack traces or internal DB schema details.
 */
export const globalErrorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error("Unhandled Express error:", err);

  if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
    res.status(400).json({
      success: false,
      message: "Malformed JSON request body.",
    });
    return;
  }

  if (err?.code === 11000) {
    res.status(409).json({
      success: false,
      message: "A record with this unique identifier already exists.",
    });
    return;
  }

  if (err?.name === "ValidationError" || err?.name === "CastError") {
    res.status(400).json({
      success: false,
      message: "Invalid input data provided.",
    });
    return;
  }

  const statusCode =
    typeof err?.statusCode === "number" && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode < 500 && typeof err?.message === "string"
        ? err.message
        : "An internal server error occurred.",
  });
};
