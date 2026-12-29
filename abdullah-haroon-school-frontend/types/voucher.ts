/**
 * Voucher and billing TypeScript interfaces matching official specification
 */

export type VoucherMode = "month_only" | "gross";

export interface ArrearsBreakdownItem {
  billing_month: string;
  voucher_no?: string | null;
  amount: number;
}

export interface FeeVoucherRecord {
  _id: string;
  voucher_no: string;          // VCH-YYYYMM-XXX
  receipt_no?: string | null;  // REC-YYYYMM-XXX
  gr_number: string;
  student_name: string;
  father_name: string;
  class_name: string;
  section?: string;
  student_type: "Regular" | "Orphanage" | string;
  billing_month: string;       // e.g. "2026-12"
  voucher_mode?: VoucherMode;
  included_months?: string[];
  arrears_breakdown?: ArrearsBreakdownItem[];
  consolidated_into_voucher_no?: string | null;
  settled_by_voucher_no?: string | null;
  issue_date?: string;
  due_date?: string;
  due_day_of_month?: number;
  monthly_fee?: number;        // Individual agreed monthly fee
  previous_arrears?: number;   // Prior unpaid balance carried forward
  total_payable?: number;      // monthly_fee + previous_arrears (no late fee)
  amount_paid?: number;        // Total paid to date (supports partial payment)
  balance_remaining?: number;  // total_payable - amount_paid
  payment_status: "Unpaid" | "Partial" | "Paid" | "Exempt";
  payment_date?: string | null;
  payment_time?: string | null;
  recorded_by_name?: string | null;
  recorded_by_user_id?: string | null;
  
  // Legacy fields preserved for backward compatibility:
  base_fee?: number;
  arrears_amount?: number;
  late_fee_amount?: number;
  late_fee_applied?: number;
  total_payable_before_due?: number;
  total_payable_after_due?: number;
  paid_date?: string | null;
  collected_by?: string | null;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VoucherStatsData {
  totalVouchers: number;
  paidCount: number;
  partialCount?: number;
  unpaidCount: number;
  exemptCount: number;
  supersededCount?: number;
  totalBilled: number;
  totalCollected: number;
  totalPending: number;
}

export interface VoucherGenerationResult {
  billingMonth: string;
  voucherMode?: VoucherMode;
  totalActiveStudents: number;
  generatedCount: number;
  skippedCount: number;
  exemptCount: number;
  regularCount: number;
  totalBilledAmount: number;
}

export interface StudentPendingMonthsResponse {
  success: boolean;
  message?: string;
  student?: {
    gr_number: string;
    student_name: string;
    father_name: string;
    class_name: string;
    monthly_fee: number;
    status: string;
    isOrphanage: boolean;
  };
  unpaidVouchers?: Array<{
    billing_month: string;
    voucher_no: string;
    voucher_mode: VoucherMode;
    payment_status: "Unpaid" | "Partial";
    balance_remaining: number;
    included_months?: string[];
  }>;
  paidOrExemptMonths?: string[];
  coveredUnpaidMonths?: string[];
}

export interface CollectFeePayload {
  voucher_no?: string;
  gr_number?: string;
  operatorId?: string;
  operatorName?: string;
  payment_amount?: number;
  payment_method?: string;
  notes?: string;
  postingDate?: string;
  billingMonth?: string;
}

export interface CollectFeeResponse {
  success: boolean;
  message: string;
  voucher?: FeeVoucherRecord;
  receipt_no?: string;
  amount_paid?: number;
  balance_remaining?: number;
  payment_status?: "Paid" | "Partial";
  payment_date?: string;
  payment_time?: string;
  recorded_by_name?: string;
  recorded_by_user_id?: string;
  late_fee_applied?: number;
}

export interface FeePaymentRecord {
  _id: string;
  receipt_no: string;          // REC-YYYYMM-XXX
  voucher_no: string;          // VCH-YYYYMM-XXX
  gr_number: string;
  student_name: string;
  class_name: string;
  amount_received: number;
  payment_date: string;        // YYYY-MM-DD
  payment_time: string;        // HH:mm:ss
  recorded_by_name: string;    // e.g. "Miss Hina"
  recorded_by_user_id: string; // e.g. "USR-102"
  payment_method?: string;
  notes?: string;
  billing_month?: string;
  createdAt?: string;
}
