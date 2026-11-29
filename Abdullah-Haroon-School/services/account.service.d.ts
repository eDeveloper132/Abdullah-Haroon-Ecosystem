import { type ISalary } from "../models/salary.model.js";
import { type IExpense } from "../models/expense.model.js";
/**
 * Generate sequential salary slip number e.g. SAL-YYYYMM-001
 */
export declare const getNextSalarySlipNo: (month: string) => Promise<string>;
/**
 * Generate sequential expense voucher number e.g. EXP-YYYYMM-001
 */
export declare const getNextExpenseVoucherNo: () => Promise<string>;
/**
 * Bulk generate monthly salary slips for all active teachers
 */
export declare const generateMonthlySalaries: (month: string, operator?: string) => Promise<{
    success: boolean;
    message: string;
    month: string;
    generatedCount: number;
    skippedCount: number;
    totalPayrollGenerated: number;
    data: ISalary[];
}>;
/**
 * Fetch paginated salary slips with search & filters
 */
export declare const fetchSalaries: (params?: {
    month?: string | undefined;
    status?: string | undefined;
    teacher_id?: string | undefined;
    q?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
}) => Promise<{
    success: boolean;
    data: (ISalary & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    })[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    count: number;
}>;
/**
 * Disburse full or partial salary payment to teacher
 */
export declare const disburseSalary: (idOrSlipNo: string, payload: {
    amount_paid: number;
    payment_method?: "Cash" | "Bank Transfer" | "Cheque";
    reference_no?: string;
    notes?: string;
    operator?: string;
}) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, ISalary, {}, import("mongoose").DefaultSchemaOptions> & ISalary & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Record a school expense or operational due
 */
export declare const createExpense: (payload: {
    voucher_no?: string;
    title: string;
    category?: any;
    expense_type?: any;
    amount: number;
    status?: "Paid" | "Pending" | "Partial";
    paid_amount?: number;
    due_date?: Date | string | null;
    payment_method?: "Cash" | "Bank Transfer" | "Cheque";
    paid_to?: string;
    receipt_invoice_no?: string;
    notes?: string;
}, operator?: string) => Promise<{
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, IExpense, {}, import("mongoose").DefaultSchemaOptions> & IExpense & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Fetch paginated expenses with filters
 */
export declare const fetchExpenses: (params?: {
    category?: string | undefined;
    status?: string | undefined;
    expense_type?: string | undefined;
    q?: string | undefined;
    from_date?: string | undefined;
    to_date?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
}) => Promise<{
    success: boolean;
    data: (IExpense & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    })[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    count: number;
}>;
/**
 * Pay outstanding due on an expense voucher
 */
export declare const payExpenseDue: (expenseId: string, payload: {
    amount_paid: number;
    payment_method?: "Cash" | "Bank Transfer" | "Cheque";
    notes?: string;
}, operator?: string) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, IExpense, {}, import("mongoose").DefaultSchemaOptions> & IExpense & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Delete expense record
 */
export declare const deleteExpense: (expenseId: string, operator?: string) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, IExpense, {}, import("mongoose").DefaultSchemaOptions> & IExpense & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Compute executive accounts overview: Incomes, Salaries, General Expenses, Net Balance, and Dues
 */
export declare const computeAccountsOverview: () => Promise<{
    incomes: {
        totalFeeIncome: any;
        otherIncome: number;
        totalIncome: any;
    };
    expenses: {
        salariesPaid: any;
        generalExpensesPaid: any;
        totalDisbursed: any;
    };
    dues: {
        pendingSalariesDue: any;
        pendingExpensesDue: any;
        totalOutstandingDues: any;
    };
    netOperatingBalance: number;
    categoryBreakdown: any[];
}>;
//# sourceMappingURL=account.service.d.ts.map