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
 * Step 5: Fee Collection & Receipt Generation
 * Checks due date:
 * - If paid on or before due date: late_fee_applied = 0
 * - If paid after due date: late_fee_applied = late_fee_amount
 * Generates sequential digital receipt REC-YYYYMM-XXX
 */
export declare const collectFee: (voucher_no_or_gr: string, options?: {
    operatorId?: string;
    postingDate?: Date;
    billingMonth?: string;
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
//# sourceMappingURL=voucher.service.d.ts.map