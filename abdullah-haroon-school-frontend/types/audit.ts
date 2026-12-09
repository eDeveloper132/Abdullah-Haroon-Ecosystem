/**
 * Audit Trail & System Activity TypeScript interfaces
 * Strictly follows Lady Nusrat Haroon School Ecosystem specifications
 */

export type AuditActionCategory =
  | "Financial"
  | "Billing"
  | "Student_Lifecycle"
  | "Administrative"
  | "Security"
  | "Faculty"
  | "Attendance"
  | "Payroll";

export type AuditSeverity = "Info" | "Success" | "Warning" | "Critical";

export interface AuditLogRecord {
  _id: string;
  action: string;
  action_category: AuditActionCategory | string;
  entity_type: string;
  entity_id: string;
  student_gr?: string;
  student_name?: string;
  class_name?: string;
  amount?: number;
  operator_name: string;
  operator_id: string;
  description: string;
  severity: AuditSeverity | string;
  details?: Record<string, any>;
  created_date: string;
  created_time: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AuditOperatorSummary {
  name: string;
  id: string;
  totalTransactions: number;
  totalAmountCollected: number;
}

export interface AuditCategoryBreakdown {
  _id: string;
  count: number;
}

export interface AuditStatsData {
  totalEvents: number;
  financialEvents: number;
  totalFinancialVolume: number;
  reversalCount: number;
  reversalAmount: number;
  activeStudents: number;
  leftStudents: number;
  totalVouchersAudited: number;
  operators: AuditOperatorSummary[];
  categoryBreakdown: AuditCategoryBreakdown[];
}

export interface AuditLogsResponse {
  success: boolean;
  data: AuditLogRecord[];
  total: number;
  page: number;
  totalPages: number;
  count: number;
  categories: string[];
  actions: string[];
  operators: string[];
}

export interface IntegrityCheckResult {
  vouchers: {
    totalChecked: number;
    gapsDetected: string[];
    duplicatesDetected: string[];
    isTamperFree: boolean;
  };
  receipts: {
    totalChecked: number;
    gapsDetected: string[];
    duplicatesDetected: string[];
    isTamperFree: boolean;
  };
  overallStatus: "VERIFIED_TAMPER_FREE" | "ANOMALY_DETECTED";
  timestamp: string;
}
