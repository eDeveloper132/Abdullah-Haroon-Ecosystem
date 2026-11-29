import type {
  DailyAttendanceResponse,
  MonthlyAttendanceResponse,
  AttendanceStatus,
  StudentAttendanceResponse,
  StudentMonthlyAttendanceResponse,
  StudentAttendanceStatus,
} from "../../types/attendance";

const getBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    return process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/+$/, "");
  }
  return "https://abdullah-haroon-school-backend.vercel.app";
};

export const getDailyAttendanceApi = async (date: string): Promise<DailyAttendanceResponse> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/attendance/daily?date=${date}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    console.error("Failed to fetch daily attendance:", err);
    return {
      success: false,
      date,
      sheet: [],
      summary: {
        totalActiveTeachers: 0,
        markedCount: 0,
        unmarkedCount: 0,
        presentCount: 0,
        absentCount: 0,
        lateCount: 0,
        leaveCount: 0,
        halfDayCount: 0,
      },
    };
  }
};

export const saveDailyAttendanceApi = async (
  date: string,
  entries: Array<{
    teacher_id: string;
    teacher_name?: string;
    designation?: string;
    status: AttendanceStatus;
    check_in_time?: string;
    check_out_time?: string;
    remarks?: string;
  }>
): Promise<{ success: boolean; message: string; count?: number }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/attendance/mark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, entries }),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to mark attendance" };
  }
};

export const getMonthlyAttendanceSummaryApi = async (
  month: string,
  teacher_id?: string
): Promise<MonthlyAttendanceResponse> => {
  const baseUrl = getBaseUrl();
  const query = new URLSearchParams({ month });
  if (teacher_id) query.set("teacher_id", teacher_id);

  try {
    const res = await fetch(`${baseUrl}/api/attendance/monthly-summary?${query.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    console.error("Failed to load monthly attendance summary:", err);
    return {
      success: false,
      month,
      totalRecords: 0,
      teachersSummary: [],
    };
  }
};

export const batchUploadTeacherAttendanceApi = async (
  entries: Array<{
    date: string;
    teacher_id: string;
    teacher_name?: string;
    designation?: string;
    status: string;
    check_in_time?: string;
    check_out_time?: string;
    remarks?: string;
  }>
): Promise<{ success: boolean; message: string; successCount?: number; skippedCount?: number }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/attendance/batch-upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entries }),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to batch upload teacher attendance" };
  }
};

export const getStudentAttendanceByClassApi = async (
  className: string,
  date: string
): Promise<StudentAttendanceResponse> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/student-attendance/class-sheet?class_name=${encodeURIComponent(className)}&date=${date}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    console.error("Failed to fetch student attendance:", err);
    return {
      success: false,
      date,
      class_name: className,
      sheet: [],
      summary: {
        totalStudents: 0,
        markedCount: 0,
        unmarkedCount: 0,
        presentCount: 0,
        absentCount: 0,
        leaveCount: 0,
        lateCount: 0,
      },
    };
  }
};

export const saveStudentAttendanceApi = async (
  date: string,
  className: string,
  entries: Array<{
    gr_number: string;
    student_name?: string;
    class_name?: string;
    section?: string;
    status: StudentAttendanceStatus;
    remarks?: string;
  }>
): Promise<{ success: boolean; message: string; count?: number }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/student-attendance/mark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, class_name: className, entries }),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to mark student attendance" };
  }
};

export const batchUploadStudentAttendanceApi = async (
  items: Array<{
    date: string;
    gr_number: string;
    student_name?: string;
    class_name?: string;
    section?: string;
    status: string;
    remarks?: string;
  }>
): Promise<{ success: boolean; message: string; successCount?: number; skippedCount?: number }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/student-attendance/batch-upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to batch upload student attendance" };
  }
};

export const getStudentMonthlyAttendanceApi = async (
  month: string,
  className?: string,
  grNumber?: string
): Promise<StudentMonthlyAttendanceResponse> => {
  const baseUrl = getBaseUrl();
  const query = new URLSearchParams({ month });
  if (className && className !== "All") query.set("class_name", className);
  if (grNumber) query.set("gr_number", grNumber);

  try {
    const res = await fetch(`${baseUrl}/api/student-attendance/monthly-summary?${query.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    console.error("Failed to load student monthly attendance:", err);
    return {
      success: false,
      month,
      class_name: className || "All Classes",
      totalRecords: 0,
      studentsSummary: [],
    };
  }
};
