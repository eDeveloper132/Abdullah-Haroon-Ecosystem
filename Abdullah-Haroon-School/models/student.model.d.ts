import { type Document, type Model } from "mongoose";
export interface IStudent extends Document {
    gr_number: string;
    student_name: string;
    father_name: string;
    class_name: string;
    section: string;
    student_type: string;
    fee_exempt: boolean;
    status: string;
    admission_date?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Student: Model<IStudent>;
export default Student;
//# sourceMappingURL=student.model.d.ts.map