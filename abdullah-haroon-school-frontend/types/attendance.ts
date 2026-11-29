export type AttendanceStatus = "Present" | "Absent" | "Late" | "Leave" | "Half-Day";

export interface AttendanceSheetRow {
  teacher_id: string;
  name: string;
  designation: string;
  subject_specialization?: string;
  assigned_classes?: string[];
  date: string;
  status: AttendanceStatus;
  is_marked: boolean;
  check_in_time?: string;
  check_out_time?: string;
  remarks?: string;
  marked_by?: string;
  record_id?: string | null;
}

export interface AttendanceDailySummary {
  totalActiveTeachers: number;
  markedCount: number;
  unmarkedCount: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  leaveCount: number;
  halfDayCount: number;
}

export interface DailyAttendanceResponse {
  success: boolean;
  date: string;
  sheet: AttendanceSheetRow[];
  summary: AttendanceDailySummary;
}

export interface TeacherMonthlyAttendanceSummary {
  teacher_id: string;
  teacher_name: string;
  designation: string;
  totalDaysMarked: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
  halfDay: number;
}

export interface MonthlyAttendanceResponse {
  success: boolean;
  month: string;
  totalRecords: number;
  teachersSummary: TeacherMonthlyAttendanceSummary[];
}
