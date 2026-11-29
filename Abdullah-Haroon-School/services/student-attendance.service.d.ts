import { type IStudentAttendance } from "../models/student-attendance.model.js";
export interface StudentAttendanceEntry {
    gr_number: string;
    student_name?: string;
    class_name?: string;
    section?: string;
    status: "Present" | "Absent" | "Leave" | "Late";
    remarks?: string;
}
export interface StudentAttendanceUploadItem {
    date: string;
    gr_number: string;
    student_name?: string;
    class_name?: string;
    section?: string;
    status: "Present" | "Absent" | "Leave" | "Late" | string;
    remarks?: string;
}
/**
 * Fetch daily attendance sheet for a specific class on a date
 */
export declare const fetchClassStudentAttendance: (className: string, date: string) => Promise<{
    success: boolean;
    date: string;
    class_name: string;
    sheet: {
        gr_number: string;
        student_name: string;
        father_name: string;
        class_name: string;
        section: string;
        student_type: string;
        date: string;
        status: "Absent" | "Late" | "Leave" | "Present";
        is_marked: boolean;
        remarks: any;
        marked_by: any;
    }[];
    summary: {
        totalStudents: number;
        markedCount: number;
        unmarkedCount: number;
        presentCount: number;
        absentCount: number;
        leaveCount: number;
        lateCount: number;
    };
}>;
/**
 * Mark daily student attendance for a class
 */
export declare const markClassStudentAttendance: (date: string, className: string, entries: StudentAttendanceEntry[], marked_by?: string) => Promise<{
    count?: never;
    data?: never;
    success: boolean;
    message: string;
    date?: never;
    class_name?: never;
} | {
    success: boolean;
    message: string;
    date: string;
    class_name: string;
    count: number;
    data: IStudentAttendance[];
}>;
/**
 * Bulk upload student attendance via Excel import
 */
export declare const batchUploadStudentAttendance: (items: StudentAttendanceUploadItem[], marked_by?: string) => Promise<{
    total?: never;
    errors?: never;
    success: boolean;
    message: string;
    count: number;
    successCount?: never;
    skippedCount?: never;
} | {
    count?: never;
    success: boolean;
    message: string;
    total: number;
    successCount: number;
    skippedCount: number;
    errors: {
        gr_number?: string;
        date?: string;
        error: string;
    }[];
}>;
/**
 * Fetch monthly attendance summary for students (class-wise or student-wise)
 */
export declare const fetchStudentMonthlySummary: (month: string, className?: string, grNumber?: string) => Promise<{
    success: boolean;
    month: string;
    class_name: string;
    totalRecords: number;
    studentsSummary: any[];
}>;
//# sourceMappingURL=student-attendance.service.d.ts.map