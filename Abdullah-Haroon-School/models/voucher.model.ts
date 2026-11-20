import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IAuditLog {
  timestamp: Date;
  user_id: string;
  action: string;
  note?: string;
}

export interface IFeeVoucher extends Document {
  voucher_no: string;          // VCH-YYYYMM-XXX (immutable sequential)
  receipt_no?: string;         // REC-YYYYMM-XXX
  gr_number: string;           // Relational link to student
  student_name: string;
  father_name: string;
  class_name: string;
  section: string;
  student_type: "Regular" | "Orphanage" | string;
  billing_month: string;       // e.g. "2024-10"
  issue_date: Date;
  due_date: Date;
  due_day_of_month: number;
  base_fee: number;            // 0 for Orphanage / Exempt
  arrears_amount: number;      // Unpaid balance carried forward
  late_fee_amount: number;     // Standard class penalty
  late_fee_applied: number;    // Applied if paid after due date
  total_payable_before_due: number;
  total_payable_after_due: number;
  payment_status: "Unpaid" | "Paid" | "Exempt";
  paid_date?: Date | null;
  collected_by?: string;
  notes?: string;
  audit_logs: IAuditLog[];
  createdAt: Date;
  updatedAt: Date;
}

const AuditLogSchema = new Schema(
  {
    timestamp: { type: Date, default: () => new Date() },
    user_id: { type: String, default: "SYSTEM" },
    action: { type: String, required: true },
    note: { type: String },
  },
  { _id: false }
);

const FeeVoucherSchema: Schema<IFeeVoucher> = new Schema(
  {
    voucher_no: {
      type: String,
      required: [true, "Voucher number is required"],
      unique: true,
      index: true,
      trim: true,
    },
    receipt_no: {
      type: String,
      index: true,
      trim: true,
      default: null,
    },
    gr_number: {
      type: String,
      required: [true, "GR Number is required"],
      index: true,
      trim: true,
    },
    student_name: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
    },
    father_name: {
      type: String,
      required: [true, "Father name is required"],
      trim: true,
    },
    class_name: {
      type: String,
      required: [true, "Class name is required"],
      index: true,
      trim: true,
    },
    section: {
      type: String,
      default: "A",
      trim: true,
    },
    student_type: {
      type: String,
      default: "Regular",
      trim: true,
    },
    billing_month: {
      type: String,
      required: [true, "Billing month is required"],
      index: true,
      trim: true,
    },
    issue_date: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    due_date: {
      type: Date,
      required: true,
    },
    due_day_of_month: {
      type: Number,
      default: 10,
    },
    base_fee: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    arrears_amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    late_fee_amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    late_fee_applied: {
      type: Number,
      default: 0,
      min: 0,
    },
    total_payable_before_due: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    total_payable_after_due: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    payment_status: {
      type: String,
      enum: ["Unpaid", "Paid", "Exempt"],
      default: "Unpaid",
      index: true,
    },
    paid_date: {
      type: Date,
      default: null,
    },
    collected_by: {
      type: String,
      default: null,
      trim: true,
    },
    notes: {
      type: String,
      default: "",
    },
    audit_logs: [AuditLogSchema],
  },
  {
    timestamps: true,
  }
);

// Compound index to guarantee only one voucher per student per billing month
FeeVoucherSchema.index({ gr_number: 1, billing_month: 1 }, { unique: true });

export const FeeVoucher: Model<IFeeVoucher> =
  mongoose.models.FeeVoucher || mongoose.model<IFeeVoucher>("FeeVoucher", FeeVoucherSchema);
