export interface TeacherRecord {
  _id: string;
  teacher_id: string;          // e.g. TCH-001
  name: string;
  father_or_husband_name?: string;
  cnic?: string;
  phone?: string;
  email?: string;
  qualification?: string;
  designation: string;         // e.g. "Senior Teacher", "Junior Teacher"
  subject_specialization?: string;
  assigned_classes: string[];
  joining_date?: string;
  monthly_base_salary: number;
  status: "Active" | "Left";
  left_date?: string | null;
  address?: string;
  bank_account_info?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherStatsData {
  total: number;
  active: number;
  left: number;
  totalMonthlyPayroll: number;
  designationBreakdown: Array<{
    _id: string;
    count: number;
  }>;
}

export interface TeachersResponse {
  success: boolean;
  data: TeacherRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  count: number;
}

export interface ParsedTeacherRow {
  id: string;
  teacher_id?: string;
  name: string;
  father_or_husband_name?: string;
  cnic?: string;
  phone?: string;
  email?: string;
  qualification?: string;
  designation?: string;
  subject_specialization?: string;
  assigned_classes?: string[];
  joining_date?: string;
  monthly_base_salary: number;
  status: "Active" | "Left";
  address?: string;
  bank_account_info?: string;
  notes?: string;
  isValid: boolean;
  errors: string[];
  uploadStatus?: "idle" | "uploading" | "success" | "error";
}
