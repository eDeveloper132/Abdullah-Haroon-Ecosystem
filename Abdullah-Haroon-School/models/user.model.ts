import mongoose, { Schema, type Document, type Model } from "mongoose";

export type UserRole = "admin" | "staff" | "teacher" | "cashier" | "student";

export const VALID_USER_ROLES: readonly UserRole[] = [
  "admin",
  "staff",
  "teacher",
  "cashier",
  "student",
] as const;

export interface IUser extends Document {
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  gr_number: string | null;
  active: boolean;
  email_verified: boolean;
  email_verified_at: Date | null;
  email_otp_hash: string | null;
  email_otp_salt: string | null;
  email_otp_expires_at: Date | null;
  email_otp_attempts: number;
  email_otp_last_sent_at: Date | null;
  last_login_at: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema<IUser> = new Schema(
  {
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
  },
  {
    timestamps: true,
    collection: "school_users",
  }
);

export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) ||
  mongoose.model<IUser>("User", UserSchema);

export default User;
