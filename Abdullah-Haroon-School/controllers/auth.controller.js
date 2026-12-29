import crypto from "node:crypto";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User, { VALID_USER_ROLES } from "../models/user.model.js";
import { claimBootstrapAdminLock, releaseBootstrapAdminLock, } from "../models/counter.model.js";
import { recordAuditEvent } from "../services/audit.service.js";
import { sendVerificationEmail } from "../services/email.service.js";
// Precomputed dummy bcrypt hash (cost 12) used to keep invalid-email login timing consistent
const DUMMY_BCRYPT_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7H4H2m7s4Y7E1C4eO9G5Y7mO0H6pQ8u";
// Strict 1-minute (60s) server-authoritative OTP TTL, attempt cap, and resend cooldown
export const OTP_TTL_SECONDS = 60;
export const OTP_TTL_MS = OTP_TTL_SECONDS * 1000;
export const OTP_MAX_ATTEMPTS = 3;
export const RESEND_COOLDOWN_MS = 60 * 1000;
const normalizeEmail = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
export function generateSixDigitOtp() {
    return String(crypto.randomInt(100000, 1000000));
}
export function generateOtpSalt() {
    return crypto.randomBytes(16).toString("hex");
}
export function hashOtp(email, otp, salt) {
    const secretKey = `${(process.env.BACKEND_API_SECRET || "lnh-otp-hmac-key").trim()}:${salt}`;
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
    active: user.active ?? true,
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
            // Clear cooldown timestamp so user can immediately retry once mail delivery is available
            await User.updateOne({ _id: user._id }, { $set: { email_otp_last_sent_at: null } }).catch(() => { });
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
                : `Account created for ${user.name} (${user.email}) with email_verified=false, but verification email failed to send.`,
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
            otpExpiresInSeconds: OTP_TTL_SECONDS,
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
        const user = await User.findOne({ email }).select("+password_hash name email role active email_verified");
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
        const email = normalizeEmail(req.body?.email);
        const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";
        if (!email || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                success: false,
                code: "INVALID_INPUT",
                message: "Provide a valid email address and 6-digit numeric verification code.",
            });
        }
        const user = await User.findOne({ email }).select("+email_otp_hash +email_otp_salt +email_otp_expires_at +email_otp_attempts name email role active email_verified");
        if (!user) {
            return res.status(400).json({
                success: false,
                code: "INVALID_OTP",
                message: "Invalid or expired verification code.",
            });
        }
        if (user.email_verified === true) {
            return res.status(200).json({
                success: true,
                alreadyVerified: true,
                emailVerified: true,
                active: user.active,
                pendingApproval: !user.active,
                message: "Your email address is already verified. You can sign in.",
            });
        }
        if (!user.email_otp_hash || !user.email_otp_salt || !user.email_otp_expires_at) {
            return res.status(400).json({
                success: false,
                code: "OTP_MISSING",
                message: "No active verification code found. Click 'Verify Your Account' to receive a new code.",
            });
        }
        // Strict server-authoritative 60-second expiry check
        if (Date.now() > user.email_otp_expires_at.getTime()) {
            user.email_otp_hash = null;
            user.email_otp_salt = null;
            user.email_otp_expires_at = null;
            user.email_otp_attempts = 0;
            await user.save();
            recordAuditEvent({
                action: "USER_EMAIL_OTP_EXPIRED",
                action_category: "Security",
                entity_type: "User",
                entity_id: String(user._id),
                operator_id: String(user._id),
                operator_name: user.name,
                description: `Expired 1-minute OTP submitted for ${user.name} (${user.email}).`,
                severity: "Info",
                details: { email: user.email },
            }).catch(() => { });
            return res.status(410).json({
                success: false,
                code: "OTP_EXPIRED",
                message: "Your 6-digit verification code has expired (1-minute limit). Please request a new verification link.",
            });
        }
        const currentAttempts = user.email_otp_attempts || 0;
        if (currentAttempts >= OTP_MAX_ATTEMPTS) {
            user.email_otp_hash = null;
            user.email_otp_salt = null;
            user.email_otp_expires_at = null;
            user.email_otp_attempts = 0;
            await user.save();
            return res.status(429).json({
                success: false,
                code: "OTP_ATTEMPTS_EXCEEDED",
                message: "Too many incorrect attempts. This code has been invalidated; please request a new verification link.",
            });
        }
        const isMatch = verifyOtpHash(email, otp, user.email_otp_salt, user.email_otp_hash);
        if (!isMatch) {
            const nextAttempts = currentAttempts + 1;
            const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS;
            if (exhausted) {
                user.email_otp_hash = null;
                user.email_otp_salt = null;
                user.email_otp_expires_at = null;
                user.email_otp_attempts = 0;
            }
            else {
                user.email_otp_attempts = nextAttempts;
            }
            await user.save();
            recordAuditEvent({
                action: "USER_EMAIL_OTP_FAILED",
                action_category: "Security",
                entity_type: "User",
                entity_id: String(user._id),
                operator_id: String(user._id),
                operator_name: user.name,
                description: `Invalid 6-digit OTP submitted for ${user.name} (${user.email}) — attempt ${nextAttempts}/${OTP_MAX_ATTEMPTS}.`,
                severity: "Warning",
                details: { email: user.email, attempt: nextAttempts, exhausted },
            }).catch(() => { });
            const remaining = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
            return res.status(exhausted ? 429 : 400).json({
                success: false,
                code: exhausted ? "OTP_ATTEMPTS_EXCEEDED" : "INVALID_OTP",
                remainingAttempts: remaining,
                message: exhausted
                    ? "Too many incorrect attempts. This code has been invalidated; please request a new verification link."
                    : `Incorrect verification code. ${remaining} attempt(s) remaining before this code is invalidated.`,
            });
        }
        user.email_verified = true;
        user.email_verified_at = new Date();
        user.email_otp_hash = null;
        user.email_otp_salt = null;
        user.email_otp_expires_at = null;
        user.email_otp_attempts = 0;
        await user.save();
        recordAuditEvent({
            action: "USER_EMAIL_VERIFIED",
            action_category: "Security",
            entity_type: "User",
            entity_id: String(user._id),
            operator_id: String(user._id),
            operator_name: user.name,
            description: `Email address verified via 6-digit OTP for ${user.name} (${user.email}).`,
            severity: "Success",
            details: { email: user.email, active: user.active },
        }).catch(() => { });
        return res.status(200).json({
            success: true,
            emailVerified: true,
            active: user.active,
            pendingApproval: !user.active,
            message: user.active
                ? "Email verified successfully! You can now sign in."
                : "Email verified successfully! Your account is now awaiting administrator activation before first sign in.",
        });
    }
    catch (error) {
        console.error("Verify email OTP error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to verify email address.",
        });
    }
};
export const resendVerificationHandler = async (req, res) => {
    try {
        const email = normalizeEmail(req.body?.email);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address.",
            });
        }
        const user = await User.findOne({ email }).select("+email_otp_last_sent_at name email role active email_verified");
        if (!user) {
            // Generic response prevents unauthenticated email enumeration
            return res.status(200).json({
                success: true,
                otpExpiresInSeconds: OTP_TTL_SECONDS,
                message: "If an unverified account exists for this email, a new verification link and 6-digit code have been sent.",
            });
        }
        if (user.email_verified === true) {
            return res.status(200).json({
                success: true,
                alreadyVerified: true,
                emailVerified: true,
                message: "Your account is already verified. Please sign in.",
            });
        }
        if (user.email_otp_last_sent_at) {
            const elapsed = Date.now() - user.email_otp_last_sent_at.getTime();
            if (elapsed < RESEND_COOLDOWN_MS) {
                const retryAfterSeconds = Math.max(1, Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000));
                return res.status(429).json({
                    success: false,
                    code: "RESEND_COOLDOWN",
                    retryAfterSeconds,
                    message: `Please wait ${retryAfterSeconds} second(s) before requesting another verification link.`,
                });
            }
        }
        const otp = generateSixDigitOtp();
        const otpSalt = generateOtpSalt();
        const otpHash = hashOtp(email, otp, otpSalt);
        const now = new Date();
        const otpExpiresAt = new Date(now.getTime() + OTP_TTL_MS);
        user.email_otp_hash = otpHash;
        user.email_otp_salt = otpSalt;
        user.email_otp_expires_at = otpExpiresAt;
        user.email_otp_attempts = 0;
        user.email_otp_last_sent_at = now;
        await user.save();
        const emailResult = await sendVerificationEmail({
            to: user.email,
            name: user.name,
            otp,
            expiresInSeconds: OTP_TTL_SECONDS,
        });
        if (!emailResult.sent) {
            user.email_otp_last_sent_at = null;
            await user.save().catch(() => { });
            recordAuditEvent({
                action: "USER_VERIFICATION_RESEND_FAILED",
                action_category: "Security",
                entity_type: "User",
                entity_id: String(user._id),
                operator_id: String(user._id),
                operator_name: user.name,
                description: `Verification resend failed for ${user.name} (${user.email}).`,
                severity: "Warning",
                details: { email: user.email, provider: emailResult.provider },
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
            entity_id: String(user._id),
            operator_id: String(user._id),
            operator_name: user.name,
            description: `New 6-digit 1-minute verification OTP and link sent to ${user.name} (${user.email}) via ${emailResult.provider}.`,
            severity: "Info",
            details: { email: user.email, provider: emailResult.provider },
        }).catch(() => { });
        return res.status(200).json({
            success: true,
            emailSent: true,
            otpExpiresInSeconds: OTP_TTL_SECONDS,
            email: user.email,
            message: "A new verification link and 6-digit code have been sent to your email. The code expires in 1 minute.",
        });
    }
    catch (error) {
        console.error("Resend verification error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to resend verification email.",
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
            .select("name email role active email_verified email_verified_at last_login_at createdAt")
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
        const updates = {};
        if (typeof req.body?.active === "boolean") {
            updates.active = req.body.active;
        }
        if (typeof req.body?.role === "string" &&
            VALID_USER_ROLES.includes(req.body.role)) {
            updates.role = req.body.role;
        }
        if (typeof req.body?.email_verified === "boolean") {
            updates.email_verified = req.body.email_verified;
            updates.email_verified_at = req.body.email_verified ? new Date() : null;
        }
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide active, role, or email_verified to update.",
            });
        }
        if (targetId === auth.admin.id &&
            (updates.active === false ||
                (updates.role && updates.role !== "admin") ||
                updates.email_verified === false)) {
            return res.status(400).json({
                success: false,
                message: "Administrators cannot deactivate, unverify, or demote their own account.",
            });
        }
        const updated = await User.findByIdAndUpdate(targetId, { $set: updates }, { new: true })
            .select("name email role active email_verified email_verified_at last_login_at createdAt")
            .lean();
        if (!updated) {
            return res.status(404).json({ success: false, message: "User account not found." });
        }
        recordAuditEvent({
            action: "USER_ACCESS_UPDATED",
            action_category: "Security",
            entity_type: "User",
            entity_id: String(updated._id),
            operator_id: auth.admin.id,
            operator_name: auth.admin.name,
            description: `Administrator ${auth.admin.name} updated access for ${updated.name} (${updated.email}): active=${updated.active}, role=${updated.role}, email_verified=${updated.email_verified}.`,
            severity: "Info",
            details: { targetEmail: updated.email, updates },
        }).catch(() => { });
        return res.status(200).json({
            success: true,
            message: "User account updated.",
            user: publicUser(updated),
        });
    }
    catch (error) {
        console.error("Update user access error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update user account.",
        });
    }
};
//# sourceMappingURL=auth.controller.js.map