import type { NextFunction, Request, Response } from "express";
export interface AuthenticatedOperator {
    id: string;
    name: string;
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
 * process.env.BACKEND_API_SECRET (or fallback process.env.SECRET_CODE).
 * Fails closed with HTTP 503 if no secret is configured.
 */
export declare const requireApiAuth: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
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