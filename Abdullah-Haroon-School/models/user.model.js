import mongoose, { Schema } from "mongoose";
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
        enum: ["admin", "staff"],
        default: "staff",
        index: true,
    },
    active: {
        type: Boolean,
        default: true,
        index: true,
    },
    last_login_at: {
        type: Date,
        default: null,
    },
}, {
    timestamps: true,
    collection: "school_users",
});
export const User = mongoose.models.User || mongoose.model("User", UserSchema);
export default User;
//# sourceMappingURL=user.model.js.map