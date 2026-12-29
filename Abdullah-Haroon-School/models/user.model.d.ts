import { type Document, type Model } from "mongoose";
export interface IUser extends Document {
    name: string;
    email: string;
    password_hash: string;
    role: "admin" | "staff";
    active: boolean;
    last_login_at: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
export declare const User: Model<IUser>;
export default User;
//# sourceMappingURL=user.model.d.ts.map