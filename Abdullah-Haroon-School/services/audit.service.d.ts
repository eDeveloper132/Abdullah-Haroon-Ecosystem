import { type IAuditLog } from "../models/audit.model.js";
export interface LogAuditParams {
    action: string;
    action_category: "Financial" | "Billing" | "Student_Lifecycle" | "Administrative" | "Security";
    entity_type: string;
    entity_id: string;
    student_gr?: string;
    student_name?: string;
    class_name?: string;
    amount?: number;
    operator_name?: string;
    operator_id?: string;
    description: string;
    severity?: "Info" | "Success" | "Warning" | "Critical";
    details?: Record<string, any>;
}
/**
 * Record a single audit entry asynchronously with exact server timestamp
 */
export declare const recordAuditEvent: (params: LogAuditParams) => Promise<IAuditLog | null>;
export interface FetchAuditLogsParams {
    category?: string | undefined;
    action?: string | undefined;
    operator?: string | undefined;
    q?: string | undefined;
    from_date?: string | undefined;
    to_date?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
}
/**
 * Fetch paginated audit logs with multi-dimensional filtering
 */
export declare const fetchAuditLogs: (params?: FetchAuditLogsParams) => Promise<{
    success: boolean;
    data: {
        _id: import("mongoose").Types.ObjectId;
        action: string;
        action_category: string;
        entity_type: string;
        entity_id: string;
        student_gr: string;
        student_name: string;
        class_name: string;
        amount: number;
        operator_name: string;
        operator_id: string;
        description: string;
        severity: string;
        details: {
            voucher_no: string;
            receipt_no: string;
            payment_method: string;
        };
        created_date: string;
        created_time: string;
        createdAt: Date;
    }[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
} | {
    success: boolean;
    data: (IAuditLog & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    })[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}>;
/**
 * Aggregate comprehensive audit statistics & financial volume
 */
export declare const fetchAuditStats: () => Promise<{
    totalAuditLogs: number;
    totalTransactions: number;
    totalVouchersGenerated: number;
    totalRegisteredStudents: number;
    totalCollectedVolume: any;
    totalReversedVolume: any;
    reversalsCount: any;
    activeStaffCount: number;
    staffBreakdown: {
        name: any;
        userId: any;
        transactionsCount: any;
        volume: any;
    }[];
    integrityStatus: {
        status: string;
        sequentialAuditPassed: boolean;
        tamperDetected: boolean;
        lastAuditCheck: string;
    };
}>;
/**
 * Verify sequential numbering tamper-proof integrity for Vouchers and Receipts
 */
export declare const verifyIntegrityCheck: () => Promise<{
    success: boolean;
    totalReceiptsChecked: number;
    integrityPassed: boolean;
    errors: string[];
    message: string;
    verifiedAt: string;
}>;
//# sourceMappingURL=audit.service.d.ts.map