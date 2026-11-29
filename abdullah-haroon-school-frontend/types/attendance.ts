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

export type StudentAttendanceStatus = "Present" | "Absent" | "Leave" | "Late";

export interface StudentAttendanceRow {
  gr_number: string;
  student_name: string;
  father_name?: string;
  class_name: string;
  section?: string;
  student_type?: string;
  date: string;
  status: StudentAttendanceStatus;
  is_marked: boolean;
  remarks?: string;
  marked_by?: string;
}

export interface StudentAttendanceDailySummary {
  totalStudents: number;
  markedCount: number;
  unmarkedCount: number;
  presentCount: number;
  absentCount: number;
  leaveCount: number;
  lateCount: number;
}

export interface StudentAttendanceResponse {
  success: boolean;
  date: string;
  class_name: string;
  sheet: StudentAttendanceRow[];
  summary: StudentAttendanceDailySummary;
}

export interface StudentMonthlyAttendanceSummary {
  gr_number: string;
  student_name: string;
  class_name: string;
  section?: string;
  totalDaysMarked: number;
  present: number;
  absent: number;
  leave: number;
  late: number;
}

export interface StudentMonthlyAttendanceResponse {
  success: boolean;
  month: string;
  class_name: string;
  totalRecords: number;
  studentsSummary: StudentMonthlyAttendanceSummary[];
}

export interface ParsedTeacherAttendanceRow {
  id: string;
  date: string;
  teacher_id: string;
  teacher_name?: string;
  designation?: string;
  status: AttendanceStatus;
  check_in_time?: string;
  check_out_time?: string;
  remarks?: string;
  isValid: boolean;
  errors: string[];
}

export interface ParsedStudentAttendanceRow {
  id: string;
  date: string;
  gr_number: string;
  student_name?: string;
  class_name?: string;
  section?: string;
  status: StudentAttendanceStatus;
  remarks?: string;
  isValid: boolean;
  errors: string[];
}
