import mongoose, { Schema } from "mongoose";
export const VALID_USER_ROLES = [
    "admin",
    "staff",
    "teacher",
    "cashier",
    "student",
];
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
        index: true,
        sparse: true,
    },
    active: {
        type: Boolean,
        default: true,
        index: true,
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
export const User = mongoose.models.User ||
    mongoose.model("User", UserSchema);
export default User;
//# sourceMappingURL=user.model.js.map