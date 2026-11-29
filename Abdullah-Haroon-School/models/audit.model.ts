import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IAuditLog extends Document {
  action: string;              // e.g. "FEE_COLLECTION", "PAYMENT_REVERSAL", "VOUCHER_GENERATED", "STUDENT_STATUS_TOGGLED", "STUDENT_ADMISSION", "RECORD_DELETED"
  action_category: string;     // "Financial" | "Billing" | "Student_Lifecycle" | "Administrative" | "Security" | "Faculty" | "Attendance" | "Payroll"
  entity_type: string;         // "FeePayment" | "FeeVoucher" | "Student" | "FeeStructure" | "Teacher" | "Attendance" | "StudentAttendance" | "SalarySlip" | "SchoolExpense"
  entity_id: string;           // Receipt #, Voucher #, GR #, Teacher ID, Slip #, EXP #, or Mongo ID
  student_gr?: string;
  student_name?: string;
  class_name?: string;
  amount?: number;             // Financial amount if applicable
  operator_name: string;       // e.g. "Miss Hina"
  operator_id: string;         // e.g. "USR-102"
  description: string;         // Human-readable summary
  severity?: "Info" | "Success" | "Warning" | "Critical";
  details?: Record<string, any>;
  created_date: string;        // YYYY-MM-DD
  created_time: string;        // HH:mm:ss
  createdAt: Date;
  updatedAt: Date;
}

const AuditLogSchema: Schema<IAuditLog> = new Schema(
  {
    action: {
      type: String,
      required: [true, "Action is required"],
      index: true,
      trim: true,
    },
    action_category: {
      type: String,
      required: true,
      index: true,
      default: "Administrative",
      enum: [
        "Financial",
        "Billing",
        "Student_Lifecycle",
        "Administrative",
        "Security",
        "Faculty",
        "Attendance",
        "Payroll",
      ],
    },
    entity_type: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    entity_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    student_gr: {
      type: String,
      trim: true,
      index: true,
      default: "",
    },
    student_name: {
      type: String,
      trim: true,
      default: "",
    },
    class_name: {
      type: String,
      trim: true,
      default: "",
    },
    amount: {
      type: Number,
      default: 0,
    },
    operator_name: {
      type: String,
      required: true,
      default: "Miss Hina",
      trim: true,
    },
    operator_id: {
      type: String,
      required: true,
      default: "USR-102",
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    severity: {
      type: String,
      default: "Info",
      enum: ["Info", "Success", "Warning", "Critical"],
    },
    details: {
      type: Schema.Types.Mixed,
      default: {},
    },
    created_date: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    created_time: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: "audit_logs",
  }
);

AuditLogSchema.index({ created_date: -1, createdAt: -1 });

export const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog || mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);

export default AuditLog;
