import { type ITeacher } from "../models/teacher.model.js";
export interface CreateTeacherInput {
    teacher_id?: string;
    name: string;
    father_or_husband_name?: string;
    cnic?: string;
    phone?: string;
    email?: string;
    qualification?: string;
    designation?: string;
    subject_specialization?: string;
    assigned_classes?: string[] | string;
    joining_date?: Date | string;
    monthly_base_salary: number;
    status?: "Active" | "Left";
    address?: string;
    bank_account_info?: string;
    notes?: string;
}
/**
 * Generate sequential teacher ID e.g. TCH-001, TCH-002...
 */
export declare const getNextTeacherId: () => Promise<string>;
/**
 * Batch create or update teachers from Excel / bulk payload
 */
export declare const batchCreateTeachers: (items: CreateTeacherInput[], operator?: string) => Promise<{
    success: boolean;
    message: string;
    count: number;
    total?: never;
    createdCount?: never;
    updatedCount?: never;
    errorCount?: never;
    errors?: never;
    data?: never;
} | {
    count?: never;
    success: boolean;
    message: string;
    total: number;
    createdCount: number;
    updatedCount: number;
    errorCount: number;
    errors: {
        row?: number;
        name?: string;
        error: string;
    }[];
    data: ITeacher[];
}>;
/**
 * Create a new teacher record
 */
export declare const createTeacher: (payload: CreateTeacherInput, operator?: string) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, ITeacher, {}, import("mongoose").DefaultSchemaOptions> & ITeacher & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Fetch paginated teachers with search and filters
 */
export declare const fetchTeachers: (params?: {
    page?: number | undefined;
    limit?: number | undefined;
    q?: string | undefined;
    status?: string | undefined;
    designation?: string | undefined;
}) => Promise<{
    success: boolean;
    data: (ITeacher & Required<{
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
 * Get teacher by MongoDB ID or teacher_id
 */
export declare const getTeacherById: (idOrTeacherId: string) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    message?: never;
    success: boolean;
    data: ITeacher & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    };
}>;
/**
 * Update teacher profile
 */
export declare const updateTeacher: (idOrTeacherId: string, rawUpdates: Partial<CreateTeacherInput>, operator?: string, skipAudit?: boolean) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, ITeacher, {}, import("mongoose").DefaultSchemaOptions> & ITeacher & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Toggle teacher active/left lifecycle status (logs a single canonical audit event)
 */
export declare const toggleTeacherStatus: (idOrTeacherId: string, targetStatus: "Active" | "Left", operator?: string) => Promise<{
    success: boolean;
    message: string;
    data: null;
} | {
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, ITeacher, {}, import("mongoose").DefaultSchemaOptions> & ITeacher & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Delete a teacher record (protected if payroll history exists)
 */
export declare const deleteTeacher: (idOrTeacherId: string, operator?: string) => Promise<{
    success: boolean;
    statusCode: number;
    message: string;
    data: null;
} | {
    statusCode?: never;
    success: boolean;
    message: string;
    data: import("mongoose").Document<unknown, {}, ITeacher, {}, import("mongoose").DefaultSchemaOptions> & ITeacher & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
/**
 * Compute aggregate teacher statistics
 */
export declare const computeTeacherStats: () => Promise<{
    total: number;
    active: number;
    left: number;
    totalMonthlyPayroll: any;
    designationBreakdown: any[];
}>;
//# sourceMappingURL=teacher.service.d.ts.map