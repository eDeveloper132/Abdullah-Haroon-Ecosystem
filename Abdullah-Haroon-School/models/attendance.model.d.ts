import { type Document, type Model } from "mongoose";
export interface IAttendance extends Document {
    date: string;
    teacher_id: string;
    teacher_name: string;
    designation?: string;
    status: "Present" | "Absent" | "Late" | "Leave" | "Half-Day";
    check_in_time?: string;
    check_out_time?: string;
    remarks?: string;
    marked_by?: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Attendance: Model<IAttendance>;
//# sourceMappingURL=attendance.model.d.ts.map