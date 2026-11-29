import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IStudentAttendance extends Document {
  date: string;                // YYYY-MM-DD format
  gr_number: string;           // Student unique GR Number
  student_name: string;
  class_name: string;
  section?: string;
  status: "Present" | "Absent" | "Leave" | "Late";
  remarks?: string;
  marked_by?: string;          // e.g. "Miss Hina (USR-102)"
  createdAt: Date;
  updatedAt: Date;
}

const StudentAttendanceSchema = new Schema<IStudentAttendance>(
  {
    date: {
      type: String,
      required: true,
      index: true,
    },
    gr_number: {
      type: String,
      required: true,
      index: true,
    },
    student_name: {
      type: String,
      required: true,
    },
    class_name: {
      type: String,
      required: true,
      index: true,
    },
    section: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["Present", "Absent", "Leave", "Late"],
      default: "Present",
      index: true,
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

// Compound unique index ensuring only one attendance record per student per date
StudentAttendanceSchema.index({ date: 1, gr_number: 1 }, { unique: true });

export const StudentAttendance: Model<IStudentAttendance> =
  mongoose.models.StudentAttendance ||
  mongoose.model<IStudentAttendance>("StudentAttendance", StudentAttendanceSchema);
