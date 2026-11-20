import { type Document, type Model } from "mongoose";
export interface IFeeStructure extends Document {
    class_name: string;
    monthly_tuition_fee: number;
    admission_fee: number;
    due_day_of_month: number;
    late_fee_amount: number;
    student_type?: string;
    fee_exempt?: boolean;
    status?: string;
    admission_date?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
export declare const FeeStructure: Model<IFeeStructure>;
export default FeeStructure;
//# sourceMappingURL=fee.model.d.ts.map