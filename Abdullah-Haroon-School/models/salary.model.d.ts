import { type Document, type Model } from "mongoose";
export interface ISalary extends Document {
    salary_slip_no: string;
    teacher_id: string;
    teacher_name: string;
    designation?: string;
    salary_month: string;
    base_salary: number;
    allowances: number;
    deductions: number;
    net_salary: number;
    payment_status: "Unpaid" | "Partial" | "Paid";
    amount_paid: number;
    balance_due: number;
    payment_date?: Date | null;
    payment_method?: "Cash" | "Bank Transfer" | "Cheque";
    reference_no?: string;
    paid_by?: string;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Salary: Model<ISalary>;
//# sourceMappingURL=salary.model.d.ts.map