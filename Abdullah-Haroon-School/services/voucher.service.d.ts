import mongoose from "mongoose";
import { type IFeeVoucher } from "../models/voucher.model.js";
export interface GenerateVouchersOptions {
    billingMonth?: string | undefined;
    dueDayOverride?: number | undefined;
    userId?: string | undefined;
    operatorName?: string | undefined;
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
 * Format current Asia/Karachi date to YYYY-MM
 */
export declare const getCurrentBillingMonth: () => string;
/**
 * One-Click Bulk Monthly Voucher Generation
 * - Strict YYYY-MM billing month validation
 * - Orphanage students excluded BEFORE reserving sequence numbers (zero sequence burn)
 * - Atomic counter block reservation (prevents races and #999 lexicographic sort crash)
 * - Non-compounding arrears carry-forward from ONLY the latest prior voucher (no N+1 queries)
 */
export declare const generateMonthlyVouchers: (options?: GenerateVouchersOptions) => Promise<VoucherGenerationResult>;
/**
 * Fee Collection & Digital Receipt Generation (REC-YYYYMM-XXX)
 * - Strict positive & non-overpayment validation
 * - Live Orphanage student check
 * - Atomic counter allocation (safe past #999 & concurrent requests)
 * - Canonical Asia/Karachi server timestamp (never trusts client clock)
 * - Transactional FeePayment + FeeVoucher persistence + awaited audit log
 */
export declare const collectFee: (voucher_no_or_gr: string, options?: {
    operatorId?: string | undefined;
    operatorName?: string | undefined;
    payment_amount?: number | undefined;
    payment_method?: string | undefined;
    notes?: string | undefined;
    billingMonth?: string | undefined;
}) => Promise<CollectFeeResult>;
/**
 * Fetch vouchers with filtering and pagination
 */
export declare const fetchVouchers: (params?: FetchVouchersParams) => Promise<{
    data: (IFeeVoucher & Required<{
        _id: mongoose.Types.ObjectId;
    }> & {
        __v: number;
    })[];
    total: number;
    page: number;
    totalPages: number;
    count: number;
}>;
/**
 * Aggregate voucher statistics for a billing month in a single $group pipeline
 */
export declare const computeVoucherStats: (billingMonth?: string) => Promise<{
    totalVouchers: any;
    paidCount: any;
    partialCount: any;
    unpaidCount: any;
    exemptCount: any;
    totalBilled: any;
    totalCollected: any;
    totalPending: any;
}>;
/**
 * Delete an UNPAID voucher by MongoDB ID or Voucher Number.
 * Paid or Partial vouchers cannot be hard-deleted (must reverse payment first).
 */
export declare const deleteVoucherById: (idOrVoucherNo: string, operator?: {
    id: string;
    name: string;
}) => Promise<{
    success: boolean;
    statusCode: number;
    message: string;
    data: null;
} | {
    statusCode?: never;
    success: boolean;
    message: string;
    data: mongoose.Document<unknown, {}, IFeeVoucher, {}, mongoose.DefaultSchemaOptions> & IFeeVoucher & Required<{
        _id: mongoose.Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Bulk delete UNPAID vouchers by array of IDs or Voucher Numbers.
 * Automatically refuses to delete Paid/Partial vouchers.
 */
export declare const batchDeleteVouchers: (idsOrVoucherNos: string[], operator?: {
    id: string;
    name: string;
}) => Promise<{
    success: boolean;
    deletedCount: number;
    message: string;
    protectedCount?: never;
} | {
    success: boolean;
    deletedCount: number;
    protectedCount: number;
    message: string;
}>;
/**
 * Reverse a fee collection (Cashier Refund / Reversal)
 * - Supports reversing both Paid and Partial vouchers
 * - Atomically marks linked FeePayment records as Reversed and resets voucher balances
 * - Returns { success: true, message, voucher }
 */
export declare const reverseFeeCollection: (target: string, options?: {
    operatorId?: string | undefined;
    operatorName?: string | undefined;
    reason?: string | undefined;
}) => Promise<{
    success: boolean;
    message: string;
    voucher?: never;
} | {
    success: boolean;
    message: string;
    voucher: mongoose.Document<unknown, {}, IFeeVoucher, {}, mongoose.DefaultSchemaOptions> & IFeeVoucher & Required<{
        _id: mongoose.Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Create a single manual fee voucher for a student
 * - Enforces strict YYYY-MM validation, Orphanage & Left exclusions BEFORE counter allocation
 * - Enforces No Discounts Policy (always derives fee from Student or Class FeeStructure)
 * - Carries forward accurate non-compounding previous arrears
 */
export declare const createSingleVoucher: (payload: {
    gr_number: string;
    billing_month: string;
    due_date?: string | undefined;
    notes?: string | undefined;
    userId?: string | undefined;
    operatorName?: string | undefined;
}) => Promise<{
    voucher?: never;
    success: boolean;
    message: string;
} | {
    success: boolean;
    message: string;
    voucher: mongoose.Document<unknown, {}, IFeeVoucher, {}, mongoose.DefaultSchemaOptions> & IFeeVoucher & Required<{
        _id: mongoose.Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Fetch paid receipts list (fee_payments & legacy voucher receipts)
 * - Properly honors billingMonth filter on FeePayment
 * - Excludes Reversed receipts from active receipts ledger
 */
export declare const fetchReceipts: (params?: {
    page?: number | undefined;
    limit?: number | undefined;
    q?: string | undefined;
    billingMonth?: string | undefined;
}) => Promise<{
    data: (import("../models/payment.model.js").IFeePayment & Required<{
        _id: mongoose.Types.ObjectId;
    }> & {
        __v: number;
    })[];
    total: number;
    page: number;
    totalPages: number;
    count: number;
} | {
    data: {
        _id: mongoose.Types.ObjectId;
        receipt_no: string | undefined;
        voucher_no: string;
        gr_number: string;
        student_name: string;
        class_name: string;
        amount_received: number;
        payment_date: string;
        payment_time: string;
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