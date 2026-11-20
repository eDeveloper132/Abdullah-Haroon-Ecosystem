/**
 * Fee structure TypeScript types
 */

export interface FeePayload {
  class_name: string;
  monthly_tuition_fee: number;
  admission_fee: number;
  due_day_of_month: number;
  late_fee_amount: number;
  student_type?: string;
  fee_exempt?: boolean | string;
  status?: string;
  admission_date?: string | Date | null;
}

export interface FeeStructureRecord extends FeePayload {
  _id: string;
  createdAt: string;
  updatedAt: string;
}

export interface ParsedFeeRow {
  id: string;
  class_name: string;
  monthly_tuition_fee: number;
  admission_fee: number;
  due_day_of_month: number;
  late_fee_amount: number;
  student_type: string;
  fee_exempt: boolean;
  status: string;
  admission_date: string;
  isValid: boolean;
  errors: string[];
  uploadStatus: "idle" | "uploading" | "success" | "skipped" | "error";
  uploadMessage?: string;
  actionTaken?: "created" | "updated" | "skipped";
}

export interface FeeStatsData {
  totalClasses: number;
  totalMonthlyProjected: number;
  avgMonthlyFee: number;
  structures: FeeStructureRecord[];
}
