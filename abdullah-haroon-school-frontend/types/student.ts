/**
 * Student-related TypeScript types
 */

export interface StudentPayload {
  gr_number: string;
  student_name: string;
  father_name: string;
  class_name: string;
  section?: string;
  student_type?: "Regular" | "Orphanage" | string;
  monthly_fee?: number;
  fee_exempt?: boolean | string;
  status?: "Active" | "Left" | string;
  admission_date?: string | Date | null;
  left_date?: string | Date | null;
}

export interface StudentRecord extends StudentPayload {
  _id: string;
  monthly_fee: number;
  status: "Active" | "Left" | string;
  createdAt: string;
  updatedAt: string;
}

export interface ParsedStudentRow {
  id: string;
  gr_number: string;
  student_name: string;
  father_name: string;
  class_name: string;
  section?: string;
  student_type: "Regular" | "Orphanage" | string;
  monthly_fee: number;
  fee_exempt: boolean;
  status: "Active" | "Left" | string;
  admission_date: string;
  left_date?: string;
  isValid: boolean;
  errors: string[];
  uploadStatus: "idle" | "uploading" | "success" | "skipped" | "error";
  uploadMessage?: string;
  actionTaken?: "created" | "updated" | "skipped";
}

export interface StudentStatsData {
  total: number;
  active: number;
  feeExempt: number;
  left?: number;
  inactive: number;
  classBreakdown: Array<{ _id: string; count: number }>;
}

export interface StudentLedgerData {
  student: StudentRecord;
  vouchers: any[];
  payments: any[];
  summary: {
    totalVouchers: number;
    totalPayments: number;
    totalBilled: number;
    totalPaid: number;
    currentBalanceDue: number;
    monthly_fee: number;
    status: string;
  };
}

export interface StudentLedgerResponse {
  success: boolean;
  data?: StudentLedgerData;
  message?: string;
}
