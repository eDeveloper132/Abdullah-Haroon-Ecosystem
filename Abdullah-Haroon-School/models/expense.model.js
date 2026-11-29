import mongoose, { Schema } from "mongoose";
const ExpenseSchema = new Schema({
    voucher_no: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
        index: true,
    },
    category: {
        type: String,
        enum: [
            "Utility_Bills",
            "Maintenance",
            "Supplies",
            "Printing_Stationery",
            "Salaries",
            "Refreshments",
            "Government_Dues",
            "Other",
        ],
        default: "Other",
        index: true,
    },
    expense_type: {
        type: String,
        enum: ["Operational_Expense", "Capital_Expense", "Payable_Due"],
        default: "Operational_Expense",
        index: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 0,
    },
    status: {
        type: String,
        enum: ["Paid", "Pending", "Partial"],
        default: "Paid",
        index: true,
    },
    paid_amount: {
        type: Number,
        default: 0,
        min: 0,
    },
    balance_due: {
        type: Number,
        default: 0,
        min: 0,
    },
    due_date: {
        type: Date,
        default: null,
    },
    payment_date: {
        type: Date,
        default: () => new Date(),
    },
    payment_method: {
        type: String,
        enum: ["Cash", "Bank Transfer", "Cheque"],
        default: "Cash",
    },
    paid_to: {
        type: String,
        trim: true,
        default: "",
    },
    receipt_invoice_no: {
        type: String,
        trim: true,
        default: "",
    },
    recorded_by: {
        type: String,
        default: "Miss Hina",
    },
    notes: {
        type: String,
        default: "",
    },
}, {
    timestamps: true,
});
export const Expense = mongoose.models.Expense || mongoose.model("Expense", ExpenseSchema);
//# sourceMappingURL=expense.model.js.map