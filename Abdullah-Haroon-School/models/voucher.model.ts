import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IAuditLog {
  timestamp: Date;
  user_id: string;
  action: string;
  note?: string;
}

export type VoucherMode = "month_only" | "gross";

export interface IArrearsBreakdownItem {
  billing_month: string;
  voucher_no?: string | null;
  amount: number;
}

export interface IFeeVoucher extends Document {
  voucher_no: string;          // VCH-YYYYMM-XXX (immutable sequential)
  receipt_no?: string | null;  // REC-YYYYMM-XXX
  gr_number: string;           // Relational link to student
  student_name: string;
  father_name: string;
  class_name: string;
  section?: string;
  student_type: "Regular" | "Orphanage" | string;
  billing_month: string;       // e.g. "2026-12"
  voucher_mode?: VoucherMode;  // "month_only" (specified month only) | "gross" (consolidated pending months)
  included_months?: string[];  // e.g. ["2026-10", "2026-11", "2026-12"]
  arrears_breakdown?: IArrearsBreakdownItem[];
  consolidated_into_voucher_no?: string | null;
  settled_by_voucher_no?: string | null;
  pre_settlement_balance?: number | null;
  issue_date?: Date;
  due_date?: Date;
  due_day_of_month?: number;
  monthly_fee: number;         // Individual agreed student monthly fee
  previous_arrears: number;    // Unpaid balance carried forward
  total_payable: number;       // monthly_fee + previous_arrears (no late fee)
  amount_paid: number;         // Paid to date (supports partial payment)
  balance_remaining: number;   // total_payable - amount_paid
  payment_status: "Unpaid" | "Partial" | "Paid" | "Exempt";
  payment_date?: Date | null;
  payment_time?: string | null;// Exact server timestamp (HH:mm:ss)
  recorded_by_name?: string | null; // e.g. "Miss Hina"
  recorded_by_user_id?: string | null; // e.g. "USR-102"
  
  // Legacy fields preserved for backward compatibility with existing records:
  base_fee?: number;
  arrears_amount?: number;
  late_fee_amount?: number;
  late_fee_applied?: number;
  total_payable_before_due?: number;
  total_payable_after_due?: number;
  paid_date?: Date | null;
  collected_by?: string;
  notes?: string;
  is_reversed?: boolean;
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

const ArrearsBreakdownSchema = new Schema(
  {
    billing_month: { type: String, required: true, trim: true },
    voucher_no: { type: String, default: null, trim: true },
    amount: { type: Number, required: true, min: 0 },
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
    voucher_mode: {
      type: String,
      enum: ["month_only", "gross"],
      default: "gross",
      index: true,
    },
    included_months: {
      type: [String],
      default: [],
    },
    arrears_breakdown: {
      type: [ArrearsBreakdownSchema],
      default: [],
    },
    consolidated_into_voucher_no: {
      type: String,
      default: null,
      trim: true,
      index: true,
    },
    settled_by_voucher_no: {
      type: String,
      default: null,
      trim: true,
      index: true,
    },
    pre_settlement_balance: {
      type: Number,
      default: null,
      min: 0,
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
    monthly_fee: {
      type: Number,
      default: 0,
      min: 0,
    },
    previous_arrears: {
      type: Number,
      default: 0,
      min: 0,
    },
    total_payable: {
      type: Number,
      default: 0,
      min: 0,
    },
    amount_paid: {
      type: Number,
      default: 0,
      min: 0,
    },
    balance_remaining: {
      type: Number,
      default: 0,
      min: 0,
    },
    base_fee: {
      type: Number,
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
      default: 0,
      min: 0,
    },
    total_payable_after_due: {
      type: Number,
      default: 0,
      min: 0,
    },
    payment_status: {
      type: String,
      enum: ["Unpaid", "Partial", "Paid", "Exempt"],
      default: "Unpaid",
      index: true,
    },
    payment_date: {
      type: Date,
      default: null,
    },
    payment_time: {
      type: String,
      default: null,
      trim: true,
    },
    recorded_by_name: {
      type: String,
      default: null,
      trim: true,
    },
    recorded_by_user_id: {
      type: String,
      default: null,
      trim: true,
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
    is_reversed: {
      type: Boolean,
      default: false,
      index: true,
    },
    audit_logs: [AuditLogSchema],
  },
  {
    timestamps: true,
  }
);

// Harmonize legacy & new specification fields seamlessly
FeeVoucherSchema.pre("save", function () {
  if (!this.monthly_fee && this.base_fee) {
    this.monthly_fee = this.base_fee;
  }
  if (!this.base_fee && this.monthly_fee) {
    this.base_fee = this.monthly_fee;
  }
  if (!this.previous_arrears && this.arrears_amount) {
    this.previous_arrears = this.arrears_amount;
  }
  if (!this.total_payable) {
    this.total_payable = (this.monthly_fee || 0) + (this.previous_arrears || 0);
  }
  if (!this.total_payable_before_due) {
    this.total_payable_before_due = this.total_payable;
  }
  if (!this.total_payable_after_due) {
    this.total_payable_after_due = this.total_payable;
  }
  if (!Array.isArray(this.included_months) || this.included_months.length === 0) {
    this.included_months = this.billing_month ? [this.billing_month] : [];
  }
  if (this.balance_remaining === undefined || this.balance_remaining === null) {
    this.balance_remaining = Math.max(0, this.total_payable - (this.amount_paid || 0));
  }
});

// Compound index to guarantee only one voucher per student per billing month
FeeVoucherSchema.index({ gr_number: 1, billing_month: 1 }, { unique: true });

export const FeeVoucher: Model<IFeeVoucher> =
  mongoose.models.FeeVoucher || mongoose.model<IFeeVoucher>("FeeVoucher", FeeVoucherSchema);
