import { type Document, type Model } from "mongoose";
export type UserRole = "admin" | "staff" | "teacher" | "cashier" | "student";
export declare const VALID_USER_ROLES: readonly UserRole[];
export interface IUser extends Document {
    name: string;
    email: string;
    password_hash: string;
    role: UserRole;
    gr_number: string | null;
    gr_number_normalized: string | null;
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
export declare function normalizeGrNumber(value: unknown): string | null;
export declare const User: Model<IUser>;
export default User;
//# sourceMappingURL=user.model.d.ts.map