import { type IAttendance } from "../models/attendance.model.js";
export interface AttendanceEntry {
    teacher_id: string;
    teacher_name?: string;
    designation?: string;
    status: "Present" | "Absent" | "Late" | "Leave" | "Half-Day";
    check_in_time?: string;
    check_out_time?: string;
    remarks?: string;
}
export interface TeacherAttendanceUploadItem {
    date: string;
    teacher_id: string;
    teacher_name?: string;
    designation?: string;
    status?: string;
    check_in_time?: string;
    check_out_time?: string;
    remarks?: string;
}
/**
 * Batch mark or update daily attendance for a specific date
 */
export declare const markDailyAttendance: (date: string, entries: AttendanceEntry[], marked_by?: string) => Promise<{
    success: boolean;
    message: string;
    date?: never;
    count?: never;
    data?: never;
} | {
    success: boolean;
    message: string;
    date: string;
    count: number;
    data: IAttendance[];
}>;
/**
 * Bulk upload teacher attendance records via Excel import
 */
export declare const batchUploadAttendance: (entries: TeacherAttendanceUploadItem[], marked_by?: string) => Promise<{
    success: boolean;
    message: string;
    count: number;
    total?: never;
    successCount?: never;
    skippedCount?: never;
    errors?: never;
} | {
    count?: never;
    success: boolean;
    message: string;
    total: number;
    successCount: number;
    skippedCount: number;
    errors: {
        teacher_id?: string;
        date?: string;
        error: string;
    }[];
}>;
/**
 * Fetch daily attendance sheet for a specific date
 * Returns all active teachers merged with their attendance status
 */
export declare const fetchAttendanceByDate: (date: string) => Promise<{
    success: boolean;
    date: string;
    sheet: {
        teacher_id: string;
        name: string;
        designation: string;
        subject_specialization: string;
        assigned_classes: string[];
        date: string;
        status: any;
        is_marked: boolean;
        check_in_time: any;
        check_out_time: any;
        remarks: any;
        marked_by: any;
        record_id: any;
    }[];
    summary: {
        totalActiveTeachers: number;
        markedCount: number;
        unmarkedCount: number;
        presentCount: number;
        absentCount: number;
        lateCount: number;
        leaveCount: number;
        halfDayCount: number;
    };
}>;
/**
 * Fetch monthly attendance summary for teacher(s) for a given month YYYY-MM
 */
export declare const fetchMonthlyAttendanceSummary: (month: string, teacher_id?: string) => Promise<{
    success: boolean;
    month: string;
    totalRecords: number;
    teachersSummary: any[];
}>;
//# sourceMappingURL=attendance.service.d.ts.map