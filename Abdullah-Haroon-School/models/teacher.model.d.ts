import { type Document, type Model } from "mongoose";
export interface ITeacher extends Document {
    teacher_id: string;
    name: string;
    father_or_husband_name?: string;
    cnic?: string;
    phone?: string;
    email?: string;
    qualification?: string;
    designation: string;
    subject_specialization?: string;
    assigned_classes: string[];
    joining_date?: Date | null;
    monthly_base_salary: number;
    status: "Active" | "Left";
    left_date?: Date | null;
    address?: string;
    bank_account_info?: string;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Teacher: Model<ITeacher>;
//# sourceMappingURL=teacher.model.d.ts.map