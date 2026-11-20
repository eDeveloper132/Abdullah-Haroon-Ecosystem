/**
 * Voucher and billing TypeScript interfaces matching official specification
 */

export interface FeeVoucherRecord {
  _id: string;
  voucher_no: string;          // VCH-YYYYMM-XXX
  receipt_no?: string | null;  // REC-YYYYMM-XXX
  gr_number: string;
  student_name: string;
  father_name: string;
  class_name: string;
  section: string;
  student_type: "Regular" | "Orphanage" | string;
  billing_month: string;       // e.g. "2024-10"
  issue_date: string;
  due_date: string;
  due_day_of_month: number;
  base_fee: number;
  arrears_amount: number;
  late_fee_amount: number;
  late_fee_applied: number;
  total_payable_before_due: number;
  total_payable_after_due: number;
  payment_status: "Unpaid" | "Paid" | "Exempt";
  paid_date?: string | null;
  collected_by?: string | null;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VoucherStatsData {
  totalVouchers: number;
  paidCount: number;
  unpaidCount: number;
  exemptCount: number;
  totalBilled: number;
  totalCollected: number;
  totalPending: number;
}

export interface VoucherGenerationResult {
  billingMonth: string;
  totalActiveStudents: number;
  generatedCount: number;
  skippedCount: number;
  exemptCount: number;
  regularCount: number;
  totalBilledAmount: number;
}

export interface CollectFeePayload {
  voucher_no?: string;
  gr_number?: string;
  operatorId?: string;
  postingDate?: string;
  billingMonth?: string;
}

export interface CollectFeeResponse {
  success: boolean;
  message: string;
  voucher?: FeeVoucherRecord;
  receipt_no?: string;
  amount_paid?: number;
  late_fee_applied?: number;
}
