import { type IFeeStructure } from "../models/fee.model.js";
export interface SanitizedFeeInput {
    class_name: string;
    monthly_tuition_fee: number;
    admission_fee: number;
    due_day_of_month: number;
    late_fee_amount: number;
    student_type?: string | undefined;
    fee_exempt?: boolean | undefined;
    status?: string | undefined;
    admission_date?: Date | null | undefined;
}
export interface FeeProcessResult {
    action: "created" | "skipped";
    isDuplicate: boolean;
    skipped: boolean;
    message: string;
    data: IFeeStructure | null;
}
export interface BatchFeeResult {
    total: number;
    successCount: number;
    skippedCount: number;
    failCount: number;
    skipped: Array<{
        class_name?: string;
        reason: string;
    }>;
    errors: Array<{
        class_name?: string;
        error: string;
    }>;
}
/**
 * Sanitize and normalize fee structure payload
 */
export declare const sanitizeFee: (payload: any) => SanitizedFeeInput;
/**
 * Validate fee structure
 */
export declare const validateFee: (data: SanitizedFeeInput) => string[];
/**
 * Save fee structure or skip if duplicate class_name exists
 */
export declare const saveFeeOrSkip: (feeData: SanitizedFeeInput) => Promise<FeeProcessResult>;
/**
 * Batch process fee structures
 */
export declare const processBatchFees: (items: any[]) => Promise<BatchFeeResult>;
/**
 * Fetch list of fee structures with pagination and search
 */
export declare const fetchFeeList: (page?: number, limit?: number, q?: string) => Promise<{
    data: (IFeeStructure & Required<{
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
 * Delete a fee structure record by MongoDB ID or class name
 */
export declare const deleteFeeById: (idOrClass: string) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, IFeeStructure, {}, import("mongoose").DefaultSchemaOptions> & IFeeStructure & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Update a fee structure by ID or class name
 */
export declare const updateFeeById: (idOrClass: string, updates: any) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, IFeeStructure, {}, import("mongoose").DefaultSchemaOptions> & IFeeStructure & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Bulk delete fee structures by array of IDs or class names
 */
export declare const batchDeleteFees: (idsOrClasses: string[]) => Promise<{
    success: boolean;
    deletedCount: number;
    message: string;
}>;
/**
 * Compute aggregate fee stats
 */
export declare const computeFeeStats: () => Promise<{
    totalClasses: number;
    totalMonthlyProjected: number;
    avgMonthlyFee: number;
    structures: (IFeeStructure & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    })[];
}>;
//# sourceMappingURL=fee.service.d.ts.map