import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ISalary extends Document {
  salary_slip_no: string;      // e.g. SAL-202411-001
  teacher_id: string;          // e.g. TCH-001
  teacher_name: string;
  designation?: string;
  salary_month: string;        // YYYY-MM
  base_salary: number;
  allowances: number;
  deductions: number;
  net_salary: number;
  payment_status: "Unpaid" | "Partial" | "Paid";
  amount_paid: number;
  balance_due: number;
  payment_date?: Date | null;
  payment_method?: "Cash" | "Bank Transfer" | "Cheque";
  reference_no?: string;
  paid_by?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SalarySchema = new Schema<ISalary>(
  {
    salary_slip_no: {
      type: String,
      required: true,
      unique: true,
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
    salary_month: {
      type: String,
      required: true,
      index: true,
    },
    base_salary: {
      type: Number,
      required: true,
      min: 0,
    },
    allowances: {
      type: Number,
      default: 0,
      min: 0,
    },
    deductions: {
      type: Number,
      default: 0,
      min: 0,
    },
    net_salary: {
      type: Number,
      required: true,
      min: 0,
    },
    payment_status: {
      type: String,
      enum: ["Unpaid", "Partial", "Paid"],
      default: "Unpaid",
      index: true,
    },
    amount_paid: {
      type: Number,
      default: 0,
      min: 0,
    },
    balance_due: {
      type: Number,
      default: 0,
      min: 0,
    },
    payment_date: {
      type: Date,
      default: null,
    },
    payment_method: {
      type: String,
      enum: ["Cash", "Bank Transfer", "Cheque"],
      default: "Cash",
    },
    reference_no: {
      type: String,
      default: "",
    },
    paid_by: {
      type: String,
      default: "",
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

// Compound unique index ensuring only 1 salary slip per teacher per month
SalarySchema.index({ salary_month: 1, teacher_id: 1 }, { unique: true });

export const Salary: Model<ISalary> =
  mongoose.models.Salary || mongoose.model<ISalary>("Salary", SalarySchema);
