import crypto from "node:crypto";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User, { VALID_USER_ROLES, normalizeGrNumber, } from "../models/user.model.js";
import Student from "../models/student.model.js";
import { acquireAdminAccessGuardLock, claimBootstrapAdminLock, releaseBootstrapAdminLock, } from "../models/counter.model.js";
import { recordAuditEvent } from "../services/audit.service.js";
import { sendVerificationEmail } from "../services/email.service.js";
// Precomputed dummy bcrypt hash (cost 12) used to keep invalid-email login timing consistent
const DUMMY_BCRYPT_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7H4H2m7s4Y7E1C4eO9G5Y7mO0H6pQ8u";
// Strict 1-minute (60s) server-authoritative OTP TTL, atomic attempt cap, and resend cooldown
export const OTP_TTL_SECONDS = 60;
export const OTP_TTL_MS = OTP_TTL_SECONDS * 1000;
export const OTP_MAX_ATTEMPTS = 3;
export const RESEND_COOLDOWN_MS = 60 * 1000;
const normalizeEmail = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
/**
 * Retrieves the server-side HMAC secret for OTP hashing.
 * Fails closed (throws) when neither OTP_HMAC_SECRET nor BACKEND_API_SECRET is configured.
 * Zero hardcoded fallback secrets.
 */
export function getOtpHmacSecret() {
    const secret = (process.env.OTP_HMAC_SECRET ||
        process.env.BACKEND_API_SECRET ||
        "").trim();
    if (!secret) {
        throw new Error("OTP signing secret is not configured on the server (set OTP_HMAC_SECRET or BACKEND_API_SECRET).");
    }
    return secret;
}
export function generateSixDigitOtp() {
    return String(crypto.randomInt(100000, 1000000));
}
export function generateOtpSalt() {
    return crypto.randomBytes(16).toString("hex");
}
export function hashOtp(email, otp, salt) {
    const secretKey = `${getOtpHmacSecret()}:${salt}`;
    return crypto
        .createHmac("sha256", secretKey)
        .update(`${email.trim().toLowerCase()}:${otp.trim()}`)
        .digest("hex");
}
export function verifyOtpHash(email, otp, salt, expectedHash) {
    const computed = hashOtp(email, otp, salt);
    const bufA = Buffer.from(computed, "hex");
    const bufB = Buffer.from(expectedHash, "hex");
    if (bufA.length !== bufB.length || bufA.length === 0) {
        return false;
    }
    return crypto.timingSafeEqual(bufA, bufB);
}
const publicUser = (user) => ({
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    gr_number: user.gr_number ?? null,
    active: user.active === true,
    approved_at: user.approved_at ?? null,
    approved_by_name: user.approved_by_name ?? null,
    deactivated_at: user.deactivated_at ?? null,
    email_verified: user.email_verified === true,
    ...(user.email_verified_at !== undefined
        ? { email_verified_at: user.email_verified_at }
        : {}),
    ...(user.last_login_at !== undefined ? { last_login_at: user.last_login_at } : {}),
    ...(user.createdAt !== undefined ? { createdAt: user.createdAt } : {}),
});
async function requireActiveAdmin(req) {
    const operatorId = req.operator?.id || "";
    if (!operatorId || !mongoose.Types.ObjectId.isValid(operatorId)) {
        return { ok: false, status: 403, message: "Administrator privileges are required." };
    }
    const actor = await User.findById(operatorId)
        .select("name role active email_verified")
        .lean();
    if (!actor || !actor.active || !actor.email_verified || actor.role !== "admin") {
        return { ok: false, status: 403, message: "Administrator privileges are required." };
    }
    return { ok: true, admin: { id: operatorId, name: actor.name } };
}
export const signupHandler = async (req, res) => {
    let claimedBootstrapLock = false;
    try {
        // Fail closed before mutating DB if OTP signing secret is missing
        getOtpHmacSecret();
        const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
        const email = normalizeEmail(req.body?.email);
        const password = typeof req.body?.password === "string" ? req.body.password : "";
        if (name.length < 2 || name.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name must be between 2 and 100 characters.",
            });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address.",
            });
        }
        if (password.length < 8 || password.length > 128) {
            return res.status(400).json({
                success: false,
                message: "Password must be between 8 and 128 characters.",
            });
        }
        const existing = await User.findOne({ email }).select("_id").lean();
        if (existing) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists.",
            });
        }
        // Only the very first user in an empty school_users collection becomes an active admin.
        // All subsequent signups are created as inactive staff pending administrator approval.
        // In BOTH cases, email_verified starts as false until verified with the 6-digit 1-minute OTP.
        const existingUserCount = await User.countDocuments();
        let isBootstrapAdmin = false;
        if (existingUserCount === 0) {
            claimedBootstrapLock = await claimBootstrapAdminLock();
            isBootstrapAdmin = claimedBootstrapLock;
        }
        const otp = generateSixDigitOtp();
        const otpSalt = generateOtpSalt();
        const otpHash = hashOtp(email, otp, otpSalt);
        const now = new Date();
        const otpExpiresAt = new Date(now.getTime() + OTP_TTL_MS);
        const passwordHash = await bcrypt.hash(password, 12);
        const user = await User.create({
            name,
            email,
            password_hash: passwordHash,
            role: isBootstrapAdmin ? "admin" : "staff",
            active: isBootstrapAdmin,
            email_verified: false,
            email_verified_at: null,
            email_otp_hash: otpHash,
            email_otp_salt: otpSalt,
            email_otp_expires_at: otpExpiresAt,
            email_otp_attempts: 0,
            email_otp_last_sent_at: now,
        });
        const emailResult = await sendVerificationEmail({
            to: user.email,
            name: user.name,
            otp,
            expiresInSeconds: OTP_TTL_SECONDS,
        });
        if (!emailResult.sent) {
            // Clear undelivered OTP AND resend cooldown so an undelivered OTP can never be used
            // and the user can immediately request a new verification link once mail is available.
            await User.updateOne({ _id: user._id, email_otp_hash: otpHash }, {
                $set: {
                    email_otp_hash: null,
                    email_otp_salt: null,
                    email_otp_expires_at: null,
                    email_otp_attempts: 0,
                    email_otp_last_sent_at: null,
                },
            }).catch(() => { });
        }
        recordAuditEvent({
            action: emailResult.sent
                ? "USER_SIGNUP_VERIFICATION_SENT"
                : "USER_SIGNUP_EMAIL_FAILED",
            action_category: "Security",
            entity_type: "User",
            entity_id: String(user._id),
            operator_id: String(user._id),
            operator_name: user.name,
            description: emailResult.sent
                ? `Account created for ${user.name} (${user.email}); 6-digit 1-minute verification OTP sent via ${emailResult.provider}.`
                : `Account created for ${user.name} (${user.email}) with email_verified=false; verification email failed and undelivered OTP was cleared.`,
            severity: emailResult.sent ? "Info" : "Warning",
            details: {
                email: user.email,
                role: user.role,
                active: user.active,
                email_verified: false,
                emailSent: emailResult.sent,
                provider: emailResult.provider,
            },
        }).catch(() => { });
        return res.status(201).json({
            success: true,
            requiresVerification: true,
            emailSent: emailResult.sent,
            otpExpiresInSeconds: emailResult.sent ? OTP_TTL_SECONDS : 0,
            pendingApproval: !isBootstrapAdmin,
            message: emailResult.sent
                ? "Account created! Enter the 6-digit verification code sent to your email (expires in 1 minute)."
                : "Account created, but we could not send the verification email right now. Use 'Verify Your Account' on the sign-in page to request a new verification link.",
            user: publicUser(user),
        });
    }
    catch (error) {
        if (claimedBootstrapLock) {
            const count = await User.countDocuments().catch(() => 1);
            if (count === 0) {
                await releaseBootstrapAdminLock().catch(() => { });
            }
        }
        if (error?.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists.",
            });
        }
        if (typeof error?.message === "string" &&
            error.message.includes("OTP signing secret is not configured")) {
            return res.status(503).json({
                success: false,
                message: "Verification service is not configured on the server.",
            });
        }
        console.error("Signup error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to create account.",
        });
    }
};
export const loginHandler = async (req, res) => {
    try {
        const email = normalizeEmail(req.body?.email);
        const password = typeof req.body?.password === "string" ? req.body.password : "";
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required.",
            });
        }
        const user = await User.findOne({ email }).select("+password_hash name email role gr_number active email_verified");
        if (!user) {
            await bcrypt.compare(password, DUMMY_BCRYPT_HASH).catch(() => { });
            recordAuditEvent({
                action: "USER_LOGIN_FAILED",
                action_category: "Security",
                entity_type: "User",
                entity_id: email,
                operator_id: "ANONYMOUS",
                operator_name: email,
                description: `Failed login attempt for unrecognized email (${email}).`,
                severity: "Warning",
                details: { email, reason: "invalid_credentials" },
            }).catch(() => { });
            return res.status(401).json({
                success: false,
                message: "Invalid email or password.",
            });
        }
        const passwordMatches = await bcrypt.compare(password, user.password_hash);
        if (!passwordMatches) {
            recordAuditEvent({
                action: "USER_LOGIN_FAILED",
                action_category: "Security",
                entity_type: "User",
                entity_id: String(user._id),
                operator_id: String(user._id),
                operator_name: user.name,
                description: `Failed login attempt (wrong password) for ${user.name} (${user.email}).`,
                severity: "Warning",
                details: { email: user.email, reason: "wrong_password" },
            }).catch(() => { });
            return res.status(401).json({
                success: false,
                message: "Invalid email or password.",
            });
        }
        // Independent Gate 1: Email Verification
        if (user.email_verified !== true) {
            recordAuditEvent({
                action: "USER_LOGIN_BLOCKED_UNVERIFIED",
                action_category: "Security",
                entity_type: "User",
                entity_id: String(user._id),
                operator_id: String(user._id),
                operator_name: user.name,
                description: `Login blocked for unverified email account ${user.name} (${user.email}).`,
                severity: "Warning",
                details: { email: user.email, email_verified: false },
            }).catch(() => { });
            return res.status(403).json({
                success: false,
                code: "EMAIL_NOT_VERIFIED",
                emailVerified: false,
                email: user.email,
                message: "Your email address is not verified yet. Click 'Verify Your Account' below to receive a new verification link and 6-digit code.",
            });
        }
        // Independent Gate 2: Administrator Activation
        if (!user.active) {
            recordAuditEvent({
                action: "USER_LOGIN_BLOCKED_INACTIVE",
                action_category: "Security",
                entity_type: "User",
                entity_id: String(user._id),
                operator_id: String(user._id),
                operator_name: user.name,
                description: `Login blocked for verified but inactive account ${user.name} (${user.email}).`,
                severity: "Warning",
                details: { email: user.email, email_verified: true, active: false },
            }).catch(() => { });
            return res.status(403).json({
                success: false,
                code: "ACCOUNT_PENDING_APPROVAL",
                emailVerified: true,
                message: "Your email is verified, and your account is awaiting administrator activation. Contact the school administrator.",
            });
        }
        user.last_login_at = new Date();
        await user.save();
        recordAuditEvent({
            action: "USER_LOGIN_SUCCESS",
            action_category: "Security",
            entity_type: "User",
            entity_id: String(user._id),
            operator_id: String(user._id),
            operator_name: user.name,
            description: `User ${user.name} (${user.email}) signed in as ${user.role}.`,
            severity: "Success",
            details: { email: user.email, role: user.role },
        }).catch(() => { });
        return res.status(200).json({
            success: true,
            message: "Login successful.",
            user: publicUser(user),
        });
    }
    catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to log in.",
        });
    }
};
export const verifyEmailOtpHandler = async (req, res) => {
    try {
        // Fail closed if OTP HMAC secret is missing
        getOtpHmacSecret();
        const email = normalizeEmail(req.body?.email);
        const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";
        if (!email || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                success: false,
                code: "INVALID_INPUT",
                message: "Provide a valid email address and 6-digit numeric verification code.",
            });
        }
        const now = new Date();
        // Atomic attempt reservation: guarantees concurrent requests cannot race past OTP_MAX_ATTEMPTS
        const claimed = await User.findOneAndUpdate({
            email,
            email_verified: { $ne: true },
            email_otp_hash: { $ne: null },
            email_otp_salt: { $ne: null },
            email_otp_expires_at: { $gt: now },
            email_otp_attempts: { $lt: OTP_MAX_ATTEMPTS },
        }, { $inc: { email_otp_attempts: 1 } }, {
            returnDocument: "after",
            projection: "+email_otp_hash +email_otp_salt +email_otp_expires_at +email_otp_attempts name email role active email_verified",
        }).lean();
        if (!claimed) {
            // Inspect read-only state to return precise failure reason & atomically clean up stale OTPs
            const existing = await User.findOne({ email })
                .select("+email_otp_hash +email_otp_expires_at +email_otp_attempts name email active email_verified")
                .lean();
            if (!existing) {
                return res.status(400).json({
                    success: false,
                    code: "INVALID_OTP",
                    message: "Invalid or expired verification code.",
                });
            }
            if (existing.email_verified === true) {
                return res.status(200).json({
                    success: true,
                    alreadyVerified: true,
                    emailVerified: true,
                    active: existing.active === true,
                    pendingApproval: existing.active !== true,
                    message: existing.active === true
                        ? "Your email address is already verified. You can sign in."
                        : "Your email is already verified, and your account request is still awaiting administrator approval before you can sign in.",
                });
            }
            if (!existing.email_otp_hash || !existing.email_otp_expires_at) {
                return res.status(400).json({
                    success: false,
                    code: "OTP_MISSING",
                    message: "No active verification code found. Click 'Verify Your Account' to receive a new code.",
                });
            }
            if (now.getTime() >= existing.email_otp_expires_at.getTime()) {
                await User.updateOne({ _id: existing._id, email_otp_hash: existing.email_otp_hash }, {
                    $set: {
                        email_otp_hash: null,
                        email_otp_salt: null,
                        email_otp_expires_at: null,
                        email_otp_attempts: 0,
                    },
                }).catch(() => { });
                recordAuditEvent({
                    action: "USER_EMAIL_OTP_EXPIRED",
                    action_category: "Security",
                    entity_type: "User",
                    entity_id: String(existing._id),
                    operator_id: String(existing._id),
                    operator_name: existing.name,
                    description: `Expired 1-minute OTP submitted for ${existing.name} (${existing.email}).`,
                    severity: "Info",
                    details: { email: existing.email },
                }).catch(() => { });
                return res.status(410).json({
                    success: false,
                    code: "OTP_EXPIRED",
                    message: "Your 6-digit verification code has expired (1-minute limit). Please request a new verification link.",
                });
            }
            // Attempt limit already reached
            await User.updateOne({ _id: existing._id, email_otp_hash: existing.email_otp_hash }, {
                $set: {
                    email_otp_hash: null,
                    email_otp_salt: null,
                    email_otp_expires_at: null,
                    email_otp_attempts: 0,
                },
            }).catch(() => { });
            return res.status(429).json({
                success: false,
                code: "OTP_ATTEMPTS_EXCEEDED",
                message: "Too many incorrect attempts. This code has been invalidated; please request a new verification link.",
            });
        }
        const isMatch = verifyOtpHash(email, otp, claimed.email_otp_salt, claimed.email_otp_hash);
        if (!isMatch) {
            const attemptCount = claimed.email_otp_attempts || 1;
            const exhausted = attemptCount >= OTP_MAX_ATTEMPTS;
            if (exhausted) {
                // Atomically invalidate only the matching OTP hash so a newer resend is never wiped
                await User.updateOne({ _id: claimed._id, email_otp_hash: claimed.email_otp_hash }, {
                    $set: {
                        email_otp_hash: null,
                        email_otp_salt: null,
                        email_otp_expires_at: null,
                        email_otp_attempts: 0,
                    },
                }).catch(() => { });
            }
            recordAuditEvent({
                action: "USER_EMAIL_OTP_FAILED",
                action_category: "Security",
                entity_type: "User",
                entity_id: String(claimed._id),
                operator_id: String(claimed._id),
                operator_name: claimed.name,
                description: `Invalid 6-digit OTP submitted for ${claimed.name} (${claimed.email}) — attempt ${attemptCount}/${OTP_MAX_ATTEMPTS}.`,
                severity: "Warning",
                details: { email: claimed.email, attempt: attemptCount, exhausted },
            }).catch(() => { });
            const remaining = Math.max(0, OTP_MAX_ATTEMPTS - attemptCount);
            return res.status(exhausted ? 429 : 400).json({
                success: false,
                code: exhausted ? "OTP_ATTEMPTS_EXCEEDED" : "INVALID_OTP",
                remainingAttempts: remaining,
                message: exhausted
                    ? "Too many incorrect attempts. This code has been invalidated; please request a new verification link."
                    : `Incorrect verification code. ${remaining} attempt(s) remaining before this code is invalidated.`,
            });
        }
        // Atomic verify-and-clear conditioned on the exact matching unexpired OTP hash
        const verified = await User.findOneAndUpdate({
            _id: claimed._id,
            email_verified: { $ne: true },
            email_otp_hash: claimed.email_otp_hash,
            email_otp_expires_at: { $gt: now },
        }, {
            $set: {
                email_verified: true,
                email_verified_at: now,
                email_otp_hash: null,
                email_otp_salt: null,
                email_otp_expires_at: null,
                email_otp_attempts: 0,
            },
        }, { returnDocument: "after" }).lean();
        if (!verified) {
            return res.status(409).json({
                success: false,
                code: "OTP_STATE_CHANGED",
                message: "Verification state changed. Please retry or sign in.",
            });
        }
        recordAuditEvent({
            action: "USER_EMAIL_VERIFIED",
            action_category: "Security",
            entity_type: "User",
            entity_id: String(verified._id),
            operator_id: String(verified._id),
            operator_name: verified.name,
            description: `Email address verified via 6-digit OTP for ${verified.name} (${verified.email}).`,
            severity: "Success",
            details: { email: verified.email, active: verified.active },
        }).catch(() => { });
        return res.status(200).json({
            success: true,
            emailVerified: true,
            active: verified.active === true,
            pendingApproval: verified.active !== true,
            message: verified.active === true
                ? "Email verified successfully! You can now sign in."
                : "Email verified successfully! Your account is not eligible to sign in yet — an administrator must approve your request first.",
        });
    }
    catch (error) {
        if (typeof error?.message === "string" &&
            error.message.includes("OTP signing secret is not configured")) {
            return res.status(503).json({
                success: false,
                message: "Verification service is not configured on the server.",
            });
        }
        console.error("Verify email OTP error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to verify email address.",
        });
    }
};
export const resendVerificationHandler = async (req, res) => {
    try {
        // Fail closed if OTP HMAC secret is missing
        getOtpHmacSecret();
        const email = normalizeEmail(req.body?.email);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address.",
            });
        }
        const now = new Date();
        const cooldownCutoff = new Date(now.getTime() - RESEND_COOLDOWN_MS);
        const otp = generateSixDigitOtp();
        const otpSalt = generateOtpSalt();
        const otpHash = hashOtp(email, otp, otpSalt);
        const otpExpiresAt = new Date(now.getTime() + OTP_TTL_MS);
        // Atomic cooldown-guarded OTP rotation (prevents concurrent double-sends & race conditions)
        const rotated = await User.findOneAndUpdate({
            email,
            email_verified: { $ne: true },
            $or: [
                { email_otp_last_sent_at: null },
                { email_otp_last_sent_at: { $exists: false } },
                { email_otp_last_sent_at: { $lte: cooldownCutoff } },
            ],
        }, {
            $set: {
                email_otp_hash: otpHash,
                email_otp_salt: otpSalt,
                email_otp_expires_at: otpExpiresAt,
                email_otp_attempts: 0,
                email_otp_last_sent_at: now,
            },
        }, {
            returnDocument: "after",
            projection: "name email role active email_verified",
        }).lean();
        if (!rotated) {
            const existing = await User.findOne({ email })
                .select("+email_otp_last_sent_at email_verified active")
                .lean();
            if (!existing) {
                // Generic response prevents unauthenticated email enumeration
                return res.status(200).json({
                    success: true,
                    otpExpiresInSeconds: OTP_TTL_SECONDS,
                    message: "If an unverified account exists for this email, a new verification link and 6-digit code have been sent.",
                });
            }
            if (existing.email_verified === true) {
                return res.status(200).json({
                    success: true,
                    alreadyVerified: true,
                    emailVerified: true,
                    active: existing.active === true,
                    pendingApproval: existing.active !== true,
                    message: existing.active === true
                        ? "Your account is already verified. Please sign in."
                        : "Your email is already verified, and your account request is awaiting administrator approval before you can sign in.",
                });
            }
            const elapsed = existing.email_otp_last_sent_at
                ? now.getTime() - existing.email_otp_last_sent_at.getTime()
                : 0;
            const retryAfterSeconds = Math.max(1, Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000));
            return res.status(429).json({
                success: false,
                code: "RESEND_COOLDOWN",
                retryAfterSeconds,
                message: `Please wait ${retryAfterSeconds} second(s) before requesting another verification link.`,
            });
        }
        const emailResult = await sendVerificationEmail({
            to: rotated.email,
            name: rotated.name,
            otp,
            expiresInSeconds: OTP_TTL_SECONDS,
        });
        if (!emailResult.sent) {
            // Clear BOTH the never-delivered OTP AND the cooldown timestamp atomically
            await User.updateOne({ _id: rotated._id, email_otp_hash: otpHash }, {
                $set: {
                    email_otp_hash: null,
                    email_otp_salt: null,
                    email_otp_expires_at: null,
                    email_otp_attempts: 0,
                    email_otp_last_sent_at: null,
                },
            }).catch(() => { });
            recordAuditEvent({
                action: "USER_VERIFICATION_RESEND_FAILED",
                action_category: "Security",
                entity_type: "User",
                entity_id: String(rotated._id),
                operator_id: String(rotated._id),
                operator_name: rotated.name,
                description: `Verification resend failed for ${rotated.name} (${rotated.email}); undelivered OTP was cleared.`,
                severity: "Warning",
                details: { email: rotated.email, provider: emailResult.provider },
            }).catch(() => { });
            return res.status(503).json({
                success: false,
                emailSent: false,
                message: "Unable to send verification email right now. Please contact the school IT administrator.",
            });
        }
        recordAuditEvent({
            action: "USER_VERIFICATION_RESENT",
            action_category: "Security",
            entity_type: "User",
            entity_id: String(rotated._id),
            operator_id: String(rotated._id),
            operator_name: rotated.name,
            description: `New 6-digit 1-minute verification OTP and link sent to ${rotated.name} (${rotated.email}) via ${emailResult.provider}.`,
            severity: "Info",
            details: { email: rotated.email, provider: emailResult.provider },
        }).catch(() => { });
        return res.status(200).json({
            success: true,
            emailSent: true,
            otpExpiresInSeconds: OTP_TTL_SECONDS,
            email: rotated.email,
            message: "A new verification link and 6-digit code have been sent to your email. The code expires in 1 minute.",
        });
    }
    catch (error) {
        if (typeof error?.message === "string" &&
            error.message.includes("OTP signing secret is not configured")) {
            return res.status(503).json({
                success: false,
                message: "Verification service is not configured on the server.",
            });
        }
        console.error("Resend verification error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to resend verification email.",
        });
    }
};
export const getSessionStatusHandler = async (req, res) => {
    try {
        // Validated authoritatively against MongoDB by createActiveOperatorGuard({ requireRoleHeader: false })
        if (!req.operator?.id || !req.operator.role) {
            return res.status(401).json({
                success: false,
                valid: false,
                code: "SESSION_INVALID",
                message: "Invalid session identity.",
            });
        }
        return res.status(200).json({
            success: true,
            valid: true,
            user: {
                id: req.operator.id,
                name: req.operator.name,
                email: req.operator.email || "",
                role: req.operator.role,
                gr_number: req.operator.gr_number ?? null,
                active: true,
                email_verified: true,
            },
        });
    }
    catch (error) {
        console.error("Session status check error:", error);
        return res.status(500).json({
            success: false,
            valid: false,
            message: "Unable to validate session.",
        });
    }
};
export const listUsersHandler = async (req, res) => {
    try {
        const auth = await requireActiveAdmin(req);
        if (!auth.ok) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }
        const users = await User.find()
            .select("name email role gr_number active approved_at approved_by_name deactivated_at email_verified email_verified_at last_login_at createdAt")
            .sort({ createdAt: -1 })
            .lean();
        return res.status(200).json({
            success: true,
            users: users.map((u) => publicUser(u)),
        });
    }
    catch (error) {
        console.error("List users error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve user accounts.",
        });
    }
};
class AdminTxAbortError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
/**
 * Pure validator for PATCH /api/auth/users/:id payload.
 * Enforces that `email_verified` is strictly OTP-only and can NEVER be manufactured
 * or mutated through the Administrator access endpoint.
 */
export function parseAdminAccessPatchBody(body) {
    const input = body && typeof body === "object" ? body : {};
    if (Object.prototype.hasOwnProperty.call(input, "email_verified")) {
        return {
            ok: false,
            status: 400,
            message: "email_verified cannot be modified by administrators; users must complete 6-digit email OTP verification.",
        };
    }
    let active;
    if (Object.prototype.hasOwnProperty.call(input, "active")) {
        if (typeof input.active !== "boolean") {
            return { ok: false, status: 400, message: "active must be a boolean." };
        }
        active = input.active;
    }
    let role;
    if (Object.prototype.hasOwnProperty.call(input, "role")) {
        if (typeof input.role !== "string" ||
            !VALID_USER_ROLES.includes(input.role)) {
            return { ok: false, status: 400, message: "Invalid user role specified." };
        }
        role = input.role;
    }
    const hasGrNumber = Object.prototype.hasOwnProperty.call(input, "gr_number");
    if (active === undefined && role === undefined && !hasGrNumber) {
        return {
            ok: false,
            status: 400,
            message: "Provide active, role, or gr_number to update.",
        };
    }
    return {
        ok: true,
        ...(active !== undefined ? { active } : {}),
        ...(role !== undefined ? { role } : {}),
        hasGrNumber,
        ...(hasGrNumber ? { rawGrNumber: input.gr_number } : {}),
    };
}
/**
 * Pure policy check verifying whether an administrator may activate a target account.
 * Requires the target's existing MongoDB `email_verified` flag to already be true.
 */
export function assertTargetEligibleForApproval(target) {
    if (target.email_verified !== true) {
        return {
            ok: false,
            status: 400,
            message: "Cannot approve this account until the user verifies their email address via OTP first.",
        };
    }
    return { ok: true };
}
function isUnsupportedTransactionError(err) {
    const code = err?.code;
    const msg = String(err?.message || "");
    return (code === 20 ||
        msg.includes("Transaction numbers are only allowed on a replica set") ||
        msg.includes("replica set member or mongos"));
}
export const updateUserAccessHandler = async (req, res) => {
    try {
        const auth = await requireActiveAdmin(req);
        if (!auth.ok) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }
        const targetId = String(req.params.id || "").trim();
        if (!mongoose.Types.ObjectId.isValid(targetId)) {
            return res.status(400).json({ success: false, message: "Invalid user ID." });
        }
        const parsedBody = parseAdminAccessPatchBody(req.body);
        if (!parsedBody.ok) {
            return res.status(parsedBody.status).json({
                success: false,
                message: parsedBody.message,
            });
        }
        const updates = {};
        if (parsedBody.active !== undefined) {
            updates.active = parsedBody.active;
        }
        if (parsedBody.role !== undefined) {
            updates.role = parsedBody.role;
        }
        let boundStudent = null;
        if (parsedBody.hasGrNumber) {
            const rawGr = parsedBody.rawGrNumber;
            if (rawGr === null || (typeof rawGr === "string" && rawGr.trim() === "")) {
                updates.gr_number = null;
                updates.gr_number_normalized = null;
            }
            else if (typeof rawGr === "string") {
                const cleanedGr = rawGr.trim();
                if (cleanedGr.length > 40 || /[/\\]/.test(cleanedGr)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid GR Number format.",
                    });
                }
                // Verify the GR Number corresponds to a real official student record
                const escapedGr = cleanedGr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                const matchedStudent = await Student.findOne({
                    gr_number: { $regex: new RegExp(`^${escapedGr}$`, "i") },
                })
                    .select("gr_number student_name class_name status")
                    .lean();
                if (!matchedStudent) {
                    return res.status(404).json({
                        success: false,
                        message: `No official student record found with GR Number "${cleanedGr}".`,
                    });
                }
                if (String(matchedStudent.status || "").trim().toLowerCase() !== "active") {
                    return res.status(400).json({
                        success: false,
                        message: `Only currently Active students can be linked to a Student portal account. GR Number "${matchedStudent.gr_number}" has status "${matchedStudent.status || "Left"}".`,
                    });
                }
                const canonicalGr = String(matchedStudent.gr_number).trim();
                const normalizedGr = normalizeGrNumber(canonicalGr);
                if (!normalizedGr) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid student GR Number.",
                    });
                }
                // Application-level uniqueness pre-check (backed by DB unique partial index on gr_number_normalized)
                const existingOwner = await User.findOne({
                    _id: { $ne: targetId },
                    $or: [
                        { gr_number_normalized: normalizedGr },
                        { gr_number: { $regex: new RegExp(`^${escapedGr}$`, "i") } },
                    ],
                })
                    .select("_id email")
                    .lean();
                if (existingOwner) {
                    return res.status(409).json({
                        success: false,
                        message: "This GR Number is already linked to another user account.",
                    });
                }
                updates.gr_number = canonicalGr;
                updates.gr_number_normalized = normalizedGr;
                boundStudent = {
                    gr_number: canonicalGr,
                    student_name: matchedStudent.student_name,
                    class_name: matchedStudent.class_name,
                    status: matchedStudent.status,
                };
            }
            else {
                return res.status(400).json({
                    success: false,
                    message: "GR Number must be a string or null.",
                });
            }
        }
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide active, role, email_verified, or gr_number to update.",
            });
        }
        if (targetId === auth.admin.id &&
            (updates.active === false || (updates.role && updates.role !== "admin"))) {
            return res.status(400).json({
                success: false,
                message: "Administrators cannot deactivate or demote their own account.",
            });
        }
        const executeUpdate = async (txSession) => {
            // Serialize concurrent administrator access mutations to eliminate snapshot write-skew
            await acquireAdminAccessGuardLock(txSession);
            const target = await User.findById(targetId)
                .select("name email role gr_number gr_number_normalized active approved_at deactivated_at email_verified")
                .session(txSession)
                .lean();
            if (!target) {
                throw new AdminTxAbortError(404, "User account not found.");
            }
            const effectiveRole = updates.role ?? target.role;
            if (updates.gr_number && effectiveRole !== "student") {
                throw new AdminTxAbortError(400, "GR Number can only be linked to accounts with the Student role.");
            }
            const finalUpdates = { ...updates };
            if (updates.role && updates.role !== "student" && (target.gr_number || target.gr_number_normalized)) {
                finalUpdates.gr_number = null;
                finalUpdates.gr_number_normalized = null;
            }
            // Enforce Signup -> OTP Email Verification -> Admin Approval order strictly using DB email_verified
            if (finalUpdates.active === true) {
                const eligibility = assertTargetEligibleForApproval(target);
                if (!eligibility.ok) {
                    throw new AdminTxAbortError(eligibility.status, eligibility.message);
                }
                if (target.active !== true) {
                    finalUpdates.approved_at = target.approved_at ?? new Date();
                    finalUpdates.approved_by_id = auth.admin.id;
                    finalUpdates.approved_by_name = auth.admin.name;
                    finalUpdates.deactivated_at = null;
                }
            }
            else if (finalUpdates.active === false && target.active === true) {
                finalUpdates.deactivated_at = new Date();
            }
            // Enforce final active, verified administrator invariant inside serialized ACID transaction
            const wasActiveVerifiedAdmin = target.role === "admin" &&
                target.active === true &&
                target.email_verified === true;
            const nextRole = finalUpdates.role ?? target.role;
            const nextActive = finalUpdates.active ?? target.active;
            const willBeActiveVerifiedAdmin = nextRole === "admin" && nextActive === true && target.email_verified === true;
            if (wasActiveVerifiedAdmin && !willBeActiveVerifiedAdmin) {
                const otherActiveAdmins = await User.countDocuments({
                    _id: { $ne: target._id },
                    role: "admin",
                    active: true,
                    email_verified: true,
                }).session(txSession);
                if (otherActiveAdmins < 1) {
                    throw new AdminTxAbortError(400, "Cannot demote, deactivate, or unverify the last active verified administrator.");
                }
            }
            const updated = await User.findByIdAndUpdate(targetId, { $set: finalUpdates }, { returnDocument: "after", session: txSession })
                .select("name email role gr_number active approved_at approved_by_name deactivated_at email_verified email_verified_at last_login_at createdAt")
                .lean();
            if (!updated) {
                throw new AdminTxAbortError(404, "User account not found.");
            }
            // Post-update invariant verification within the same ACID transaction
            if (wasActiveVerifiedAdmin && !willBeActiveVerifiedAdmin) {
                const remainingAdmins = await User.countDocuments({
                    role: "admin",
                    active: true,
                    email_verified: true,
                }).session(txSession);
                if (remainingAdmins < 1) {
                    throw new AdminTxAbortError(409, "Operation aborted to prevent leaving the system without an active verified administrator.");
                }
            }
            return { updated, finalUpdates };
        };
        let txResult = null;
        const txSession = await mongoose.startSession();
        try {
            await txSession.withTransaction(async () => {
                txResult = await executeUpdate(txSession);
            });
        }
        catch (txErr) {
            if (isUnsupportedTransactionError(txErr)) {
                // Fail closed: never allow unserialized fallback for administrator access mutations
                throw new AdminTxAbortError(503, "Administrator access updates require a replica-set MongoDB deployment with ACID transaction support.");
            }
            throw txErr;
        }
        finally {
            await txSession.endSession();
        }
        const finalized = txResult;
        if (!finalized) {
            return res.status(500).json({
                success: false,
                message: "Unable to update user account.",
            });
        }
        const { updated, finalUpdates } = finalized;
        const isApprovalEvent = Boolean(finalUpdates.approved_at);
        recordAuditEvent({
            action: isApprovalEvent ? "USER_ACCESS_APPROVED" : "USER_ACCESS_UPDATED",
            action_category: "Security",
            entity_type: "User",
            entity_id: String(updated._id),
            operator_id: auth.admin.id,
            operator_name: auth.admin.name,
            description: isApprovalEvent
                ? `Administrator ${auth.admin.name} approved account request for ${updated.name} (${updated.email}) with role=${updated.role}.`
                : `Administrator ${auth.admin.name} updated access for ${updated.name} (${updated.email}): active=${updated.active}, role=${updated.role}, email_verified=${updated.email_verified}, gr_number=${updated.gr_number ?? "none"}.`,
            severity: isApprovalEvent ? "Success" : "Info",
            details: {
                targetEmail: updated.email,
                updates: finalUpdates,
                ...(boundStudent ? { boundStudent } : {}),
            },
        }).catch(() => { });
        return res.status(200).json({
            success: true,
            message: "User account updated.",
            user: publicUser(updated),
            ...(boundStudent ? { boundStudent } : {}),
        });
    }
    catch (error) {
        if (error instanceof AdminTxAbortError) {
            return res.status(error.status).json({
                success: false,
                message: error.message,
            });
        }
        if (error?.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This GR Number is already linked to another user account.",
            });
        }
        console.error("Update user access error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update user account.",
        });
    }
};
//# sourceMappingURL=auth.controller.js.map