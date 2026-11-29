import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IExpense extends Document {
  voucher_no: string;          // e.g. EXP-202411-001
  title: string;               // e.g. "K-Electric Bill - Main Campus"
  category:
    | "Utility_Bills"
    | "Maintenance"
    | "Supplies"
    | "Printing_Stationery"
    | "Salaries"
    | "Refreshments"
    | "Government_Dues"
    | "Other";
  expense_type: "Operational_Expense" | "Capital_Expense" | "Payable_Due";
  amount: number;
  status: "Paid" | "Pending" | "Partial";
  paid_amount: number;
  balance_due: number;
  due_date?: Date | null;
  payment_date?: Date | null;
  payment_method?: "Cash" | "Bank Transfer" | "Cheque";
  paid_to?: string;            // Vendor / Payee
  receipt_invoice_no?: string;
  recorded_by?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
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
  },
  {
    timestamps: true,
  }
);

export const Expense: Model<IExpense> =
  mongoose.models.Expense || mongoose.model<IExpense>("Expense", ExpenseSchema);
