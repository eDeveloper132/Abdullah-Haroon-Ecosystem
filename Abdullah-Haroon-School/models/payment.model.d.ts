import { type Document, type Model } from "mongoose";
export interface IFeePayment extends Document {
    receipt_no: string;
    voucher_no: string;
    billing_month?: string;
    gr_number: string;
    student_name: string;
    class_name: string;
    amount_received: number;
    payment_date: string;
    payment_time: string;
    recorded_by_name: string;
    recorded_by_user_id: string;
    payment_method?: string;
    status?: "Completed" | "Reversed";
    reversed_at?: Date | null;
    reversal_reason?: string;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const FeePayment: Model<IFeePayment>;
export default FeePayment;
//# sourceMappingURL=payment.model.d.ts.map