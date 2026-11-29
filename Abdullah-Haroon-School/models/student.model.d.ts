import { type Document, type Model } from "mongoose";
export interface IStudent extends Document {
    gr_number: string;
    student_name: string;
    father_name: string;
    class_name: string;
    section?: string;
    student_type: "Regular" | "Orphanage" | string;
    monthly_fee: number;
    fee_exempt: boolean;
    status: "Active" | "Left" | string;
    admission_date?: Date | null;
    left_date?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Student: Model<IStudent>;
export default Student;
//# sourceMappingURL=student.model.d.ts.map