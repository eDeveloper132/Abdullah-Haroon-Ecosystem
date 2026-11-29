import { type IFeeVoucher } from "../models/voucher.model.js";
export interface GenerateVouchersOptions {
    billingMonth?: string | undefined;
    dueDayOverride?: number | undefined;
    userId?: string | undefined;
}
export interface FetchVouchersParams {
    billingMonth?: string | undefined;
    class_name?: string | undefined;
    section?: string | undefined;
    status?: string | undefined;
    q?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
}
export interface VoucherGenerationResult {
    billingMonth: string;
    totalActiveStudents: number;
    generatedCount: number;
    skippedCount: number;
    exemptCount: number;
    regularCount: number;
    totalBilledAmount: number;
}
export interface CollectFeeResult {
    success: boolean;
    message: string;
    voucher?: IFeeVoucher;
    receipt_no?: string;
    amount_paid?: number;
    balance_remaining?: number;
    payment_status?: "Paid" | "Partial";
    payment_date?: string;
    payment_time?: string;
    recorded_by_name?: string;
    recorded_by_user_id?: string;
    late_fee_applied?: number;
}
/**
 * Format Date to YYYY-MM
 */
export declare const getCurrentBillingMonth: () => string;
/**
 * Step 3: One-Click Bulk Monthly Voucher Generation
 * Strictly enforces all business rules:
 * - Orphanage student rule: base_fee=0, arrears=0, late_fee=0, status=Exempt
 * - Automatic arrears carry-forward from prior unpaid billing records
 * - Tamper-proof sequential numbering: VCH-YYYYMM-XXX
 */
export declare const generateMonthlyVouchers: (options?: GenerateVouchersOptions) => Promise<VoucherGenerationResult>;
/**
 * Step 4 & 5: Fee Collection & Partial Payment Recording (Rules 3, 5, 6)
 * - Supports partial payments at collection time (carrying forward remaining balance).
 * - Automatic staff attribution: captures recorded_by_name and recorded_by_user_id.
 * - Exact server date (YYYY-MM-DD) and timestamp (HH:mm:ss) recorded into fee_payments table.
 * - Zero late fee penalty applied.
 */
export declare const collectFee: (voucher_no_or_gr: string, options?: {
    operatorId?: string | undefined;
    operatorName?: string | undefined;
    payment_amount?: number | undefined;
    payment_method?: string | undefined;
    notes?: string | undefined;
    postingDate?: Date | undefined;
    billingMonth?: string | undefined;
}) => Promise<CollectFeeResult>;
/**
 * Step 4: Class-Wise Voucher Querying (sorted by class and section for printing)
 */
export declare const fetchVouchers: (params?: FetchVouchersParams) => Promise<{
    data: (IFeeVoucher & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    })[];
    total: number;
    page: number;
    totalPages: number;
    count: number;
}>;
/**
 * Aggregate voucher statistics for a billing month
 */
export declare const computeVoucherStats: (billingMonth?: string) => Promise<{
    totalVouchers: number;
    paidCount: number;
    partialCount: number;
    unpaidCount: number;
    exemptCount: number;
    totalBilled: any;
    totalCollected: any;
    totalPending: any;
}>;
/**
 * Delete a voucher by MongoDB ID or Voucher Number
 */
export declare const deleteVoucherById: (idOrVoucherNo: string) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, IFeeVoucher, {}, import("mongoose").DefaultSchemaOptions> & IFeeVoucher & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Bulk delete vouchers by array of IDs or Voucher Numbers
 */
export declare const batchDeleteVouchers: (idsOrVoucherNos: string[]) => Promise<{
    success: boolean;
    deletedCount: number;
    message: string;
}>;
/**
 * Reverse a fee collection (Cashier Refund / Reversal)
 */
export declare const reverseFeeCollection: (target: string, options?: {
    operatorId?: string;
    reason?: string;
}) => Promise<{
    success: boolean;
    message: string;
    voucher?: never;
} | {
    success: boolean;
    message: string;
    voucher: import("mongoose").Document<unknown, {}, IFeeVoucher, {}, import("mongoose").DefaultSchemaOptions> & IFeeVoucher & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Create a single manual fee voucher for a student
 */
export declare const createSingleVoucher: (payload: {
    gr_number: string;
    billing_month: string;
    due_date?: string;
    base_fee?: number;
    late_fee_amount?: number;
    notes?: string;
    userId?: string;
}) => Promise<{
    voucher?: never;
    success: boolean;
    message: string;
} | {
    success: boolean;
    message: string;
    voucher: import("mongoose").Document<unknown, {}, IFeeVoucher, {}, import("mongoose").DefaultSchemaOptions> & IFeeVoucher & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Fetch paid receipts list (Table 3: fee_payments & legacy voucher receipts)
 */
export declare const fetchReceipts: (params?: {
    page?: number | undefined;
    limit?: number | undefined;
    q?: string | undefined;
    billingMonth?: string | undefined;
}) => Promise<{
    data: (import("../models/payment.model.js").IFeePayment & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    })[];
    total: number;
    page: number;
    totalPages: number;
    count: number;
} | {
    data: {
        _id: import("mongoose").Types.ObjectId;
        receipt_no: string | undefined;
        voucher_no: string;
        gr_number: string;
        student_name: string;
        class_name: string;
        amount_received: number;
        payment_date: string | undefined;
        payment_time: string | undefined;
        recorded_by_name: string;
        recorded_by_user_id: string;
        billing_month: string;
    }[];
    total: number;
    page: number;
    totalPages: number;
    count: number;
}>;
//# sourceMappingURL=voucher.service.d.ts.map