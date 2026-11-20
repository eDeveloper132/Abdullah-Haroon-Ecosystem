import mongoose, { Schema } from "mongoose";
const AuditLogSchema = new Schema({
    timestamp: { type: Date, default: () => new Date() },
    user_id: { type: String, default: "SYSTEM" },
    action: { type: String, required: true },
    note: { type: String },
}, { _id: false });
const FeeVoucherSchema = new Schema({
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
}, {
    timestamps: true,
});
// Compound index to guarantee only one voucher per student per billing month
FeeVoucherSchema.index({ gr_number: 1, billing_month: 1 }, { unique: true });
export const FeeVoucher = mongoose.models.FeeVoucher || mongoose.model("FeeVoucher", FeeVoucherSchema);
//# sourceMappingURL=voucher.model.js.map