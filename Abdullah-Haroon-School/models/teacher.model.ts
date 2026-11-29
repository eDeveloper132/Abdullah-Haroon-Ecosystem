import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ITeacher extends Document {
  teacher_id: string;          // e.g. TCH-001, unique
  name: string;
  father_or_husband_name?: string;
  cnic?: string;
  phone?: string;
  email?: string;
  qualification?: string;
  designation: string;         // e.g. "Senior Teacher", "Junior Teacher", "Headmaster", "Subject Specialist"
  subject_specialization?: string; // e.g. "Mathematics", "Science", "Urdu", "English"
  assigned_classes: string[];  // e.g. ["Class 9", "Class 10"]
  joining_date?: Date | null;
  monthly_base_salary: number; // Monthly agreed salary
  status: "Active" | "Left";
  left_date?: Date | null;
  address?: string;
  bank_account_info?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TeacherSchema = new Schema<ITeacher>(
  {
    teacher_id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    father_or_husband_name: {
      type: String,
      trim: true,
      default: "",
    },
    cnic: {
      type: String,
      trim: true,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      default: "",
    },
    qualification: {
      type: String,
      trim: true,
      default: "",
    },
    designation: {
      type: String,
      trim: true,
      default: "Teacher",
    },
    subject_specialization: {
      type: String,
      trim: true,
      default: "",
    },
    assigned_classes: {
      type: [String],
      default: [],
    },
    joining_date: {
      type: Date,
      default: () => new Date(),
    },
    monthly_base_salary: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ["Active", "Left"],
      default: "Active",
      index: true,
    },
    left_date: {
      type: Date,
      default: null,
    },
    address: {
      type: String,
      trim: true,
      default: "",
    },
    bank_account_info: {
      type: String,
      trim: true,
      default: "Cash",
    },
    notes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export const Teacher: Model<ITeacher> =
  mongoose.models.Teacher || mongoose.model<ITeacher>("Teacher", TeacherSchema);
