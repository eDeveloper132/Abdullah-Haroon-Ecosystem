import { type Document, type Model } from "mongoose";
export interface IStudentAttendance extends Document {
    date: string;
    gr_number: string;
    student_name: string;
    class_name: string;
    section?: string;
    status: "Present" | "Absent" | "Leave" | "Late";
    remarks?: string;
    marked_by?: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const StudentAttendance: Model<IStudentAttendance>;
//# sourceMappingURL=student-attendance.model.d.ts.map