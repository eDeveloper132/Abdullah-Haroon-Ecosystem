import { type IAuditLog } from "../models/audit.model.js";
export interface LogAuditParams {
    action: string;
    action_category: "Financial" | "Billing" | "Student_Lifecycle" | "Administrative" | "Security" | "Faculty" | "Attendance" | "Payroll" | string;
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
    count: number;
    categories: string[];
    actions: string[];
    operators: string[];
} | {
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
            billing_month: string;
            due_date: Date | undefined;
            payment_status: "Exempt" | "Paid" | "Partial" | "Unpaid";
        };
        created_date: string | undefined;
        created_time: string | undefined;
        createdAt: Date;
    }[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    count: number;
    categories: string[];
    actions: string[];
    operators: string[];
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
    count: number;
    categories: string[];
    actions: string[];
    operators: string[];
}>;
/**
 * Aggregate comprehensive audit statistics & financial volume across entire school ecosystem
 */
export declare const fetchAuditStats: () => Promise<{
    totalEvents: number;
    totalAuditLogs: number;
    totalTransactions: number;
    totalFinancialVolume: any;
    totalCollectedVolume: any;
    totalSalaryDisbursed: any;
    totalExpensesVolume: any;
    financialEvents: number;
    reversalCount: any;
    reversalsCount: any;
    reversalAmount: any;
    totalReversedVolume: any;
    totalVouchersGenerated: number;
    totalVouchersAudited: number;
    totalRegisteredStudents: number;
    activeStudents: number;
    leftStudents: number;
    totalTeachers: number;
    activeTeachers: number;
    totalAttendanceAudited: number;
    activeStaffCount: number;
    staffBreakdown: {
        name: any;
        userId: any;
        transactionsCount: any;
        volume: any;
    }[];
    operators: {
        name: any;
        id: any;
        totalTransactions: any;
        totalAmountCollected: any;
    }[];
    categoryBreakdown: {
        _id: string;
        count: number;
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
    result: {
        vouchers: {
            totalChecked: number;
            gapsDetected: string[];
            duplicatesDetected: string[];
            isTamperFree: boolean;
        };
        receipts: {
            totalChecked: number;
            gapsDetected: string[];
            duplicatesDetected: string[];
            isTamperFree: boolean;
        };
        overallStatus: "ANOMALY_DETECTED" | "VERIFIED_TAMPER_FREE";
        timestamp: string;
    };
    totalReceiptsChecked: number;
    totalVouchersChecked: number;
    integrityPassed: boolean;
    errors: string[];
    message: string;
    verifiedAt: string;
}>;
//# sourceMappingURL=audit.service.d.ts.map