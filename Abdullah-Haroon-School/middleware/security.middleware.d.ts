import type { NextFunction, Request, Response } from "express";
export type OperatorRole = "admin" | "staff" | "teacher" | "cashier" | "student";
export interface AuthenticatedOperator {
    id: string;
    name: string;
    email?: string;
    role: OperatorRole | null;
    gr_number?: string | null;
}
export interface AuthenticatedRequest extends Request {
    operator?: AuthenticatedOperator;
}
/**
 * Zero-dependency security headers middleware (Helmet equivalent).
 */
export declare const securityHeadersMiddleware: (_req: Request, res: Response, next: NextFunction) => void;
/**
 * Zero-dependency sliding-window IP rate limiter.
 */
export declare const createRateLimiter: (maxRequests?: number, windowMs?: number) => (req: Request, res: Response, next: NextFunction) => void;
/**
 * Server-to-server / API Authentication middleware.
 * Validates Authorization: Bearer <secret> or X-API-Key: <secret> against
 * process.env.BACKEND_API_SECRET.
 * Fails closed with HTTP 503 if no secret is configured.
 */
export declare const requireApiAuth: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
/**
 * Factory for live MongoDB operator revalidation middleware.
 * - When `requireRoleHeader` is true (default for all protected routes), fails closed with HTTP 403
 *   when X-Operator-Role is missing.
 * - Rejects deleted, inactive, or unverified accounts immediately (eliminates stale 7-day sessions).
 * - Replaces req.operator role/name/email/gr_number with authoritative database values.
 */
export declare const createActiveOperatorGuard: (options?: {
    requireRoleHeader?: boolean;
}) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const requireActiveOperator: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
/**
 * Role-based access guard middleware (defense in depth behind Next.js BFF proxy).
 */
export declare const requireRole: (...allowed: OperatorRole[]) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
/**
 * Role guard with read/write separation (e.g., GET allowed for more roles than mutations).
 */
export declare const requireRoleByMethod: (readRoles: OperatorRole[], writeRoles: OperatorRole[], customCheck?: (req: AuthenticatedRequest) => boolean) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
/**
 * Global serverless-safe MongoDB connection guard.
 * Guarantees every API route has an active connection even on warm Vercel containers.
 */
export declare const ensureDbConnection: (_req: Request, _res: Response, next: NextFunction) => Promise<void>;
/**
 * Global JSON 404 handler.
 */
export declare const notFoundHandler: (req: Request, res: Response) => void;
/**
 * Global JSON error handler — prevents leaking stack traces or internal DB schema details.
 */
export declare const globalErrorHandler: (err: any, _req: Request, res: Response, _next: NextFunction) => void;
//# sourceMappingURL=security.middleware.d.ts.map