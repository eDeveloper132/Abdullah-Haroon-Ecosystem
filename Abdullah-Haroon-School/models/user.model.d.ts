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
    approved_at: Date | null;
    approved_by_id: string | null;
    approved_by_name: string | null;
    deactivated_at: Date | null;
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
/**
 * Ensures critical auth indexes (including uniq_school_users_gr_number_normalized)
 * exist on startup/cold start. Fails fast if a duplicate-key conflict prevents index creation.
 */
export declare function ensureUserAuthIndexes(): Promise<void>;
export default User;
//# sourceMappingURL=user.model.d.ts.map