/**
 * Student-related TypeScript types
 */

export interface StudentPayload {
  gr_number: string;
  student_name: string;
  father_name: string;
  class_name: string;
  section?: string;
  student_type?: string;
  fee_exempt?: boolean | string;
  status?: string;
  admission_date?: string | Date | null;
}

export interface StudentRecord extends StudentPayload {
  _id: string;
  createdAt: string;
  updatedAt: string;
}

export interface ParsedStudentRow {
  id: string;
  gr_number: string;
  student_name: string;
  father_name: string;
  class_name: string;
  section: string;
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

export interface StudentStatsData {
  total: number;
  active: number;
  feeExempt: number;
  inactive: number;
  classBreakdown: Array<{ _id: string; count: number }>;
}
