import { type Document, type Model } from "mongoose";
export interface IAuditLog {
    timestamp: Date;
    user_id: string;
    action: string;
    note?: string;
}
export interface IFeeVoucher extends Document {
    voucher_no: string;
    receipt_no?: string;
    gr_number: string;
    student_name: string;
    father_name: string;
    class_name: string;
    section?: string;
    student_type: "Regular" | "Orphanage" | string;
    billing_month: string;
    issue_date?: Date;
    due_date?: Date;
    due_day_of_month?: number;
    monthly_fee: number;
    previous_arrears: number;
    total_payable: number;
    amount_paid: number;
    balance_remaining: number;
    payment_status: "Unpaid" | "Partial" | "Paid" | "Exempt";
    payment_date?: Date | null;
    payment_time?: string | null;
    recorded_by_name?: string | null;
    recorded_by_user_id?: string | null;
    base_fee?: number;
    arrears_amount?: number;
    late_fee_amount?: number;
    late_fee_applied?: number;
    total_payable_before_due?: number;
    total_payable_after_due?: number;
    paid_date?: Date | null;
    collected_by?: string;
    notes?: string;
    is_reversed?: boolean;
    audit_logs: IAuditLog[];
    createdAt: Date;
    updatedAt: Date;
}
export declare const FeeVoucher: Model<IFeeVoucher>;
//# sourceMappingURL=voucher.model.d.ts.map