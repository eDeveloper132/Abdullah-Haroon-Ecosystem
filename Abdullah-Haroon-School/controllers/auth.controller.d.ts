import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/security.middleware.js";
export declare const OTP_TTL_SECONDS = 60;
export declare const OTP_TTL_MS: number;
export declare const OTP_MAX_ATTEMPTS = 3;
export declare const RESEND_COOLDOWN_MS: number;
/**
 * Retrieves the server-side HMAC secret for OTP hashing.
 * Fails closed (throws) when neither OTP_HMAC_SECRET nor BACKEND_API_SECRET is configured.
 * Zero hardcoded fallback secrets.
 */
export declare function getOtpHmacSecret(): string;
export declare function generateSixDigitOtp(): string;
export declare function generateOtpSalt(): string;
export declare function hashOtp(email: string, otp: string, salt: string): string;
export declare function verifyOtpHash(email: string, otp: string, salt: string, expectedHash: string): boolean;
export declare const signupHandler: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const loginHandler: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const verifyEmailOtpHandler: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const resendVerificationHandler: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getSessionStatusHandler: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const listUsersHandler: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const updateUserAccessHandler: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=auth.controller.d.ts.map