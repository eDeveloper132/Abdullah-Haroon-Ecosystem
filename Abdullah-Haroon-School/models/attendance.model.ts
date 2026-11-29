import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IAttendance extends Document {
  date: string;                // YYYY-MM-DD format
  teacher_id: string;          // e.g. TCH-001
  teacher_name: string;
  designation?: string;
  status: "Present" | "Absent" | "Late" | "Leave" | "Half-Day";
  check_in_time?: string;      // e.g. "07:45 AM"
  check_out_time?: string;     // e.g. "01:30 PM"
  remarks?: string;
  marked_by?: string;          // e.g. "Miss Hina (USR-102)"
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    date: {
      type: String,
      required: true,
      index: true,
    },
    teacher_id: {
      type: String,
      required: true,
      index: true,
    },
    teacher_name: {
      type: String,
      required: true,
    },
    designation: {
      type: String,
      default: "Teacher",
    },
    status: {
      type: String,
      enum: ["Present", "Absent", "Late", "Leave", "Half-Day"],
      default: "Present",
      index: true,
    },
    check_in_time: {
      type: String,
      default: "",
    },
    check_out_time: {
      type: String,
      default: "",
    },
    remarks: {
      type: String,
      default: "",
    },
    marked_by: {
      type: String,
      default: "Miss Hina",
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index ensuring only one record per teacher per day
AttendanceSchema.index({ date: 1, teacher_id: 1 }, { unique: true });

export const Attendance: Model<IAttendance> =
  mongoose.models.Attendance || mongoose.model<IAttendance>("Attendance", AttendanceSchema);
