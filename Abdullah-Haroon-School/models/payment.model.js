import mongoose, { Schema } from "mongoose";
const FeePaymentSchema = new Schema({
    receipt_no: {
        type: String,
        required: [true, "Receipt number is required"],
        unique: true,
        index: true,
        trim: true,
    },
    voucher_no: {
        type: String,
        required: [true, "Voucher number is required"],
        index: true,
        trim: true,
    },
    billing_month: {
        type: String,
        index: true,
        trim: true,
        default: "",
    },
    gr_number: {
        type: String,
        required: [true, "GR Number is required"],
        index: true,
        trim: true,
    },
    student_name: {
        type: String,
        required: true,
        trim: true,
    },
    class_name: {
        type: String,
        required: true,
        trim: true,
    },
    amount_received: {
        type: Number,
        required: true,
        min: 0,
    },
    payment_date: {
        type: String,
        required: true,
        trim: true,
        index: true,
    },
    payment_time: {
        type: String,
        required: true,
        trim: true,
    },
    recorded_by_name: {
        type: String,
        required: true,
        default: "Portal Administrator",
        trim: true,
    },
    recorded_by_user_id: {
        type: String,
        required: true,
        default: "SYSTEM-PORTAL",
        trim: true,
    },
    payment_method: {
        type: String,
        default: "Cash",
        trim: true,
    },
    status: {
        type: String,
        enum: ["Completed", "Reversed"],
        default: "Completed",
        index: true,
    },
    reversed_at: {
        type: Date,
        default: null,
    },
    reversal_reason: {
        type: String,
        default: "",
    },
    notes: {
        type: String,
        default: "",
    },
}, {
    timestamps: true,
    collection: "fee_payments",
});
export const FeePayment = mongoose.models.FeePayment || mongoose.model("FeePayment", FeePaymentSchema);
export default FeePayment;
//# sourceMappingURL=payment.model.js.map