import { type Document, type Model } from "mongoose";
export interface IExpense extends Document {
    voucher_no: string;
    title: string;
    category: "Utility_Bills" | "Maintenance" | "Supplies" | "Printing_Stationery" | "Salaries" | "Refreshments" | "Government_Dues" | "Other";
    expense_type: "Operational_Expense" | "Capital_Expense" | "Payable_Due";
    amount: number;
    status: "Paid" | "Pending" | "Partial";
    paid_amount: number;
    balance_due: number;
    due_date?: Date | null;
    payment_date?: Date | null;
    payment_method?: "Cash" | "Bank Transfer" | "Cheque";
    paid_to?: string;
    receipt_invoice_no?: string;
    recorded_by?: string;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Expense: Model<IExpense>;
//# sourceMappingURL=expense.model.d.ts.map