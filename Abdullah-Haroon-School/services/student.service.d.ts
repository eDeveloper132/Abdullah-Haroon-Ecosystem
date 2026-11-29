import { type IStudent } from "../models/student.model.js";
export interface SanitizedStudentInput {
    gr_number: string;
    student_name: string;
    father_name: string;
    class_name: string;
    section: string;
    student_type: string;
    fee_exempt: boolean;
    status: string;
    admission_date: Date | null;
}
export interface StudentProcessResult {
    action: "created" | "skipped";
    isDuplicate: boolean;
    skipped: boolean;
    message: string;
    data: IStudent | null;
}
export interface BatchProcessResult {
    total: number;
    successCount: number;
    skippedCount: number;
    failCount: number;
    skipped: Array<{
        gr_number?: string;
        student_name?: string;
        reason: string;
    }>;
    errors: Array<{
        gr_number?: string;
        error: string;
    }>;
}
/**
 * Sanitize and normalize raw student payload from request
 */
export declare const sanitizeStudent: (payload: any) => SanitizedStudentInput;
/**
 * Validate required fields
 */
export declare const validateStudent: (data: SanitizedStudentInput) => string[];
/**
 * Check duplicate and save student or skip
 */
export declare const saveStudentOrSkip: (studentData: SanitizedStudentInput) => Promise<StudentProcessResult>;
/**
 * Batch process array of students
 */
export declare const processBatchStudents: (items: any[]) => Promise<BatchProcessResult>;
/**
 * Fetch students list with pagination and search
 */
export declare const fetchStudentsList: (page?: number, limit?: number, q?: string) => Promise<{
    data: (IStudent & Required<{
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
 * Compute aggregate student statistics
 */
export declare const computeStudentStats: () => Promise<{
    total: number;
    active: number;
    feeExempt: number;
    inactive: number;
    classBreakdown: any[];
}>;
/**
 * Delete a student record by MongoDB ID or GR Number
 */
export declare const deleteStudentById: (idOrGr: string) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, IStudent, {}, import("mongoose").DefaultSchemaOptions> & IStudent & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Update a student record by ID or GR Number
 */
export declare const updateStudentById: (idOrGr: string, updates: any) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, IStudent, {}, import("mongoose").DefaultSchemaOptions> & IStudent & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Bulk delete students by array of IDs or GR Numbers
 */
export declare const batchDeleteStudents: (idsOrGrs: string[]) => Promise<{
    success: boolean;
    deletedCount: number;
    message: string;
}>;
//# sourceMappingURL=student.service.d.ts.map