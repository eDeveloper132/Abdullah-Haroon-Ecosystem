export type SalaryPaymentStatus = "Unpaid" | "Partial" | "Paid";

export interface SalaryRecord {
  _id: string;
  salary_slip_no: string;      // SAL-YYYYMM-001
  teacher_id: string;
  teacher_name: string;
  designation?: string;
  salary_month: string;        // YYYY-MM
  base_salary: number;
  allowances: number;
  deductions: number;
  net_salary: number;
  payment_status: SalaryPaymentStatus;
  amount_paid: number;
  balance_due: number;
  payment_date?: string | null;
  payment_method?: "Cash" | "Bank Transfer" | "Cheque";
  reference_no?: string;
  paid_by?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ExpenseCategory =
  | "Utility_Bills"
  | "Maintenance"
  | "Supplies"
  | "Printing_Stationery"
  | "Salaries"
  | "Refreshments"
  | "Government_Dues"
  | "Other";

export type ExpenseType = "Operational_Expense" | "Capital_Expense" | "Payable_Due";
export type ExpenseStatus = "Paid" | "Pending" | "Partial";

export interface ExpenseRecord {
  _id: string;
  voucher_no: string;          // EXP-YYYYMM-001
  title: string;
  category: ExpenseCategory;
  expense_type: ExpenseType;
  amount: number;
  status: ExpenseStatus;
  paid_amount: number;
  balance_due: number;
  due_date?: string | null;
  payment_date?: string | null;
  payment_method?: "Cash" | "Bank Transfer" | "Cheque";
  paid_to?: string;
  receipt_invoice_no?: string;
  recorded_by?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AccountsOverviewData {
  incomes: {
    totalFeeIncome: number;
    otherIncome: number;
    totalIncome: number;
  };
  expenses: {
    salariesPaid: number;
    generalExpensesPaid: number;
    totalDisbursed: number;
  };
  dues: {
    pendingSalariesDue: number;
    pendingExpensesDue: number;
    totalOutstandingDues: number;
  };
  netOperatingBalance: number;
  categoryBreakdown: Array<{
    _id: string;
    totalAmount: number;
    count: number;
  }>;
}

export interface SalariesResponse {
  success: boolean;
  data: SalaryRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  count: number;
}

export interface ExpensesResponse {
  success: boolean;
  data: ExpenseRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  count: number;
}
