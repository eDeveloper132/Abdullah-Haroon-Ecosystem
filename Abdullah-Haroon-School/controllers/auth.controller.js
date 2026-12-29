import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import { claimBootstrapAdminLock, releaseBootstrapAdminLock, } from "../models/counter.model.js";
import { recordAuditEvent } from "../services/audit.service.js";
// Precomputed dummy bcrypt hash (cost 12) used to keep invalid-email login timing consistent
const DUMMY_BCRYPT_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7H4H2m7s4Y7E1C4eO9G5Y7mO0H6pQ8u";
const normalizeEmail = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
const publicUser = (user) => ({
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active ?? true,
    ...(user.last_login_at !== undefined ? { last_login_at: user.last_login_at } : {}),
    ...(user.createdAt !== undefined ? { createdAt: user.createdAt } : {}),
});
async function requireActiveAdmin(req) {
    const operatorId = req.operator?.id || "";
    if (!operatorId || !mongoose.Types.ObjectId.isValid(operatorId)) {
        return { ok: false, status: 403, message: "Administrator privileges are required." };
    }
    const actor = await User.findById(operatorId).select("name role active").lean();
    if (!actor || !actor.active || actor.role !== "admin") {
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
        // Atomic counter lock eliminates race conditions on concurrent initial signups.
        // All subsequent signups are created as inactive staff pending administrator approval.
        const existingUserCount = await User.countDocuments();
        let isBootstrapAdmin = false;
        if (existingUserCount === 0) {
            claimedBootstrapLock = await claimBootstrapAdminLock();
            isBootstrapAdmin = claimedBootstrapLock;
        }
        const passwordHash = await bcrypt.hash(password, 12);
        const user = await User.create({
            name,
            email,
            password_hash: passwordHash,
            role: isBootstrapAdmin ? "admin" : "staff",
            active: isBootstrapAdmin,
        });
        recordAuditEvent({
            action: isBootstrapAdmin ? "USER_ADMIN_BOOTSTRAPPED" : "USER_SIGNUP_PENDING_APPROVAL",
            action_category: "Security",
            entity_type: "User",
            entity_id: String(user._id),
            operator_id: String(user._id),
            operator_name: user.name,
            description: isBootstrapAdmin
                ? `Initial school administrator account created for ${user.name} (${user.email}).`
                : `New staff signup submitted by ${user.name} (${user.email}) — pending administrator approval.`,
            severity: isBootstrapAdmin ? "Success" : "Info",
            details: {
                email: user.email,
                role: user.role,
                active: user.active,
            },
        }).catch(() => { });
        return res.status(201).json({
            success: true,
            pendingApproval: !isBootstrapAdmin,
            message: isBootstrapAdmin
                ? "Administrator account created successfully. You can now sign in."
                : "Account created and is pending administrator approval. An administrator must activate your account before you can sign in.",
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
        const user = await User.findOne({ email }).select("+password_hash name email role active");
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
        if (!user.active) {
            recordAuditEvent({
                action: "USER_LOGIN_BLOCKED_INACTIVE",
                action_category: "Security",
                entity_type: "User",
                entity_id: String(user._id),
                operator_id: String(user._id),
                operator_name: user.name,
                description: `Login blocked for unapproved or inactive account ${user.name} (${user.email}).`,
                severity: "Warning",
                details: { email: user.email, active: false },
            }).catch(() => { });
            return res.status(403).json({
                success: false,
                message: "Your account is pending administrator approval or has been deactivated. Contact the school administrator.",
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
export const listUsersHandler = async (req, res) => {
    try {
        const auth = await requireActiveAdmin(req);
        if (!auth.ok) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }
        const users = await User.find()
            .select("name email role active last_login_at createdAt")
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
        if (req.body?.role === "admin" || req.body?.role === "staff") {
            updates.role = req.body.role;
        }
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide active (boolean) or role ('admin' | 'staff') to update.",
            });
        }
        if (targetId === auth.admin.id &&
            (updates.active === false || updates.role === "staff")) {
            return res.status(400).json({
                success: false,
                message: "Administrators cannot deactivate or demote their own account.",
            });
        }
        const updated = await User.findByIdAndUpdate(targetId, { $set: updates }, { new: true })
            .select("name email role active last_login_at createdAt")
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
            description: `Administrator ${auth.admin.name} updated access for ${updated.name} (${updated.email}): active=${updated.active}, role=${updated.role}.`,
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