import crypto from "node:crypto";
import mongoose from "mongoose";
import { connectDB } from "../db/mongoose.js";
import User, { ensureUserAuthIndexes } from "../models/user.model.js";
import { recordAuditEvent } from "../services/audit.service.js";
/**
 * Constant-time string comparison to prevent timing side-channel attacks.
 */
function timingSafeCompare(a, b) {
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
export const securityHeadersMiddleware = (_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.setHeader("X-DNS-Prefetch-Control", "off");
    if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
        res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    next();
};
/**
 * Zero-dependency sliding-window IP rate limiter.
 */
export const createRateLimiter = (maxRequests = 300, windowMs = 60_000) => {
    const store = new Map();
    return (req, res, next) => {
        const now = Date.now();
        const forwarded = req.headers["x-forwarded-for"];
        const ip = (Array.isArray(forwarded)
            ? forwarded[0]
            : typeof forwarded === "string"
                ? forwarded.split(",")[0]
                : req.ip || "unknown")?.trim() || "unknown";
        // Periodic cleanup to avoid unbounded map growth in long-running processes
        if (store.size > 5000) {
            for (const [key, entry] of store.entries()) {
                if (entry.resetAt <= now)
                    store.delete(key);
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
 * process.env.BACKEND_API_SECRET.
 * Fails closed with HTTP 503 if no secret is configured.
 */
export const requireApiAuth = (req, res, next) => {
    if (req.method === "OPTIONS") {
        next();
        return;
    }
    const configuredSecret = (process.env.BACKEND_API_SECRET || "").trim();
    if (!configuredSecret) {
        res.status(503).json({
            success: false,
            message: "Backend API authentication secret is not configured on the server.",
        });
        return;
    }
    const authHeader = req.headers.authorization;
    const apiKeyHeader = req.headers["x-api-key"];
    let providedToken = "";
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
        providedToken = authHeader.slice(7).trim();
    }
    else if (typeof apiKeyHeader === "string") {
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
    const rawOpRole = req.headers["x-operator-role"];
    const operatorId = typeof rawOpId === "string" && rawOpId.trim()
        ? rawOpId.trim().slice(0, 64)
        : "SYSTEM-PORTAL";
    const operatorName = typeof rawOpName === "string" && rawOpName.trim()
        ? rawOpName.trim().slice(0, 100)
        : "Portal Administrator";
    const allowedRoles = new Set([
        "admin",
        "staff",
        "teacher",
        "cashier",
        "student",
    ]);
    const rawRoleText = typeof rawOpRole === "string" ? rawOpRole.trim().toLowerCase() : "";
    if (rawRoleText && !allowedRoles.has(rawRoleText)) {
        res.status(403).json({
            success: false,
            message: "Forbidden: unrecognized operator role.",
        });
        return;
    }
    // Fail closed: missing X-Operator-Role never defaults to admin
    const operatorRole = rawRoleText
        ? rawRoleText
        : null;
    req.operator = { id: operatorId, name: operatorName, role: operatorRole };
    next();
};
/**
 * Factory for live MongoDB operator revalidation middleware.
 * - When `requireRoleHeader` is true (default for all protected routes), fails closed with HTTP 403
 *   when X-Operator-Role is missing.
 * - Rejects deleted, inactive, or unverified accounts immediately (eliminates stale 7-day sessions).
 * - Replaces req.operator role/name/email/gr_number with authoritative database values.
 */
export const createActiveOperatorGuard = (options = {}) => {
    const requireRoleHeader = options.requireRoleHeader !== false;
    return async (req, res, next) => {
        if (req.method === "OPTIONS") {
            next();
            return;
        }
        if (requireRoleHeader && !req.operator?.role) {
            res.status(403).json({
                success: false,
                message: "Forbidden: operator role header is required.",
            });
            return;
        }
        const operatorId = (req.operator?.id || "").trim();
        if (!operatorId || !mongoose.Types.ObjectId.isValid(operatorId)) {
            res.status(401).json({
                success: false,
                valid: false,
                code: "SESSION_INVALID",
                message: "Unauthorized: valid operator identity is required.",
            });
            return;
        }
        try {
            const dbUser = await User.findById(operatorId)
                .select("name email role active email_verified gr_number")
                .lean();
            if (!dbUser) {
                res.status(401).json({
                    success: false,
                    valid: false,
                    code: "SESSION_INVALID",
                    message: "Unauthorized: user account no longer exists.",
                });
                return;
            }
            if (dbUser.email_verified !== true) {
                res.status(403).json({
                    success: false,
                    valid: false,
                    code: "EMAIL_NOT_VERIFIED",
                    message: "Forbidden: email verification is required.",
                });
                return;
            }
            if (!dbUser.active) {
                res.status(403).json({
                    success: false,
                    valid: false,
                    code: "ACCOUNT_INACTIVE",
                    message: "Forbidden: account is inactive or deactivated.",
                });
                return;
            }
            // Authoritative database state overrides any stale cookie/header role
            req.operator = {
                id: String(dbUser._id),
                name: dbUser.name,
                email: dbUser.email,
                role: dbUser.role,
                gr_number: dbUser.gr_number ?? null,
            };
            next();
        }
        catch (err) {
            next(err);
        }
    };
};
export const requireActiveOperator = createActiveOperatorGuard({
    requireRoleHeader: true,
});
function auditRoleDenial(req, reason) {
    if (mongoose.connection.readyState !== 1)
        return;
    recordAuditEvent({
        action: "ACCESS_DENIED_ROLE",
        action_category: "Security",
        entity_type: "Route",
        entity_id: `${req.method} ${req.originalUrl || req.path}`,
        operator_id: req.operator?.id || "UNKNOWN",
        operator_name: req.operator?.name || "Unknown Operator",
        description: `Role "${req.operator?.role || "none"}" denied ${req.method} ${req.originalUrl || req.path} (${reason}).`,
        severity: "Warning",
        details: {
            role: req.operator?.role || null,
            method: req.method,
            path: req.originalUrl || req.path,
            reason,
        },
    }).catch(() => { });
}
/**
 * Role-based access guard middleware (defense in depth behind Next.js BFF proxy).
 */
export const requireRole = (...allowed) => {
    const allowedSet = new Set(allowed);
    return (req, res, next) => {
        if (req.method === "OPTIONS") {
            next();
            return;
        }
        const role = req.operator?.role;
        if (!role || !allowedSet.has(role)) {
            auditRoleDenial(req, "role_not_allowed");
            res.status(403).json({
                success: false,
                message: "Forbidden: your account role is not permitted to access this resource.",
            });
            return;
        }
        next();
    };
};
/**
 * Role guard with read/write separation (e.g., GET allowed for more roles than mutations).
 */
export const requireRoleByMethod = (readRoles, writeRoles, customCheck) => {
    const readSet = new Set(readRoles);
    const writeSet = new Set(writeRoles);
    return (req, res, next) => {
        if (req.method === "OPTIONS") {
            next();
            return;
        }
        const role = req.operator?.role;
        const isRead = req.method === "GET" || req.method === "HEAD";
        const allowed = isRead ? readSet : writeSet;
        if (!role || !allowed.has(role) || (customCheck && !customCheck(req))) {
            auditRoleDenial(req, isRead ? "read_denied" : "write_denied");
            res.status(403).json({
                success: false,
                message: "Forbidden: your account role is not permitted to perform this operation.",
            });
            return;
        }
        next();
    };
};
/**
 * Global serverless-safe MongoDB connection guard.
 * Guarantees every API route has an active connection even on warm Vercel containers.
 */
export const ensureDbConnection = async (_req, _res, next) => {
    try {
        await connectDB();
        await ensureUserAuthIndexes();
        next();
    }
    catch (err) {
        next(err);
    }
};
/**
 * Global JSON 404 handler.
 */
export const notFoundHandler = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
};
/**
 * Global JSON error handler — prevents leaking stack traces or internal DB schema details.
 */
export const globalErrorHandler = (err, _req, res, _next) => {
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
    const statusCode = typeof err?.statusCode === "number" && err.statusCode >= 400 && err.statusCode < 600
        ? err.statusCode
        : 500;
    res.status(statusCode).json({
        success: false,
        message: statusCode < 500 && typeof err?.message === "string"
            ? err.message
            : "An internal server error occurred.",
    });
};
//# sourceMappingURL=security.middleware.js.map