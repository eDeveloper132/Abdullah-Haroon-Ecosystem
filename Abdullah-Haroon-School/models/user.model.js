import mongoose, { Schema } from "mongoose";
export const VALID_USER_ROLES = [
    "admin",
    "staff",
    "teacher",
    "cashier",
    "student",
];
export function normalizeGrNumber(value) {
    if (typeof value !== "string")
        return null;
    const cleaned = value.trim();
    return cleaned ? cleaned.toLowerCase() : null;
}
const UserSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        index: true,
        lowercase: true,
        trim: true,
        maxlength: 254,
    },
    password_hash: {
        type: String,
        required: true,
        select: false,
    },
    role: {
        type: String,
        enum: ["admin", "staff", "teacher", "cashier", "student"],
        default: "staff",
        index: true,
    },
    gr_number: {
        type: String,
        trim: true,
        maxlength: 40,
        default: null,
    },
    gr_number_normalized: {
        type: String,
        lowercase: true,
        trim: true,
        maxlength: 40,
        default: null,
    },
    active: {
        type: Boolean,
        default: false,
        index: true,
    },
    approved_at: {
        type: Date,
        default: null,
    },
    approved_by_id: {
        type: String,
        default: null,
        trim: true,
    },
    approved_by_name: {
        type: String,
        default: null,
        trim: true,
    },
    deactivated_at: {
        type: Date,
        default: null,
    },
    email_verified: {
        type: Boolean,
        default: false,
        index: true,
    },
    email_verified_at: {
        type: Date,
        default: null,
    },
    email_otp_hash: {
        type: String,
        default: null,
        select: false,
    },
    email_otp_salt: {
        type: String,
        default: null,
        select: false,
    },
    email_otp_expires_at: {
        type: Date,
        default: null,
        select: false,
    },
    email_otp_attempts: {
        type: Number,
        default: 0,
        select: false,
    },
    email_otp_last_sent_at: {
        type: Date,
        default: null,
        select: false,
    },
    last_login_at: {
        type: Date,
        default: null,
    },
}, {
    timestamps: true,
    collection: "school_users",
});
// Database-level case-insensitive uniqueness for bound student GR numbers.
// Partial filter allows unlimited unbound/non-student users with gr_number_normalized: null.
UserSchema.index({ gr_number_normalized: 1 }, {
    unique: true,
    name: "uniq_school_users_gr_number_normalized",
    partialFilterExpression: {
        gr_number_normalized: { $type: "string", $gt: "" },
    },
});
UserSchema.pre("validate", function () {
    this.gr_number =
        typeof this.gr_number === "string" && this.gr_number.trim()
            ? this.gr_number.trim()
            : null;
    this.gr_number_normalized = normalizeGrNumber(this.gr_number);
});
export const User = mongoose.models.User ||
    mongoose.model("User", UserSchema);
let userIndexesPromise = null;
/**
 * Ensures critical auth indexes (including uniq_school_users_gr_number_normalized)
 * exist on startup/cold start. Fails fast if a duplicate-key conflict prevents index creation.
 */
export async function ensureUserAuthIndexes() {
    if (!userIndexesPromise) {
        userIndexesPromise = User.createIndexes()
            .then(() => undefined)
            .catch((err) => {
            userIndexesPromise = null;
            throw err;
        });
    }
    return userIndexesPromise;
}
export default User;
//# sourceMappingURL=user.model.js.map