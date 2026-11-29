import type { StudentPayload } from "../../types/student";
import type { UploadApiResponse, GetStudentsResponse, GetStatsResponse } from "../../types/api";

const getBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    return process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/+$/, "");
  }
  return "https://abdullah-haroon-school-backend.vercel.app";
};

/**
 * Send single student payload to backend
 */
export const uploadStudentApi = async (payload: StudentPayload): Promise<UploadApiResponse> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/data/upload`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Student saved" : "Failed to save"),
      action: data.action,
      skipped: data.skipped,
      isDuplicate: data.isDuplicate,
      data: data.data,
      error: !res.ok ? data.message || "Server error" : undefined,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error. Please check backend connection.",
      error: err.message,
    };
  }
};

/**
 * Fetch students list from backend with filters & pagination
 */
export const getStudentsApi = async (params: {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  class_name?: string;
  student_type?: string;
} = {}): Promise<GetStudentsResponse> => {
  const baseUrl = getBaseUrl();
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.q) searchParams.set("q", params.q);
  if (params.status) searchParams.set("status", params.status);
  if (params.class_name) searchParams.set("class_name", params.class_name);
  if (params.student_type) searchParams.set("student_type", params.student_type);

  try {
    const res = await fetch(`${baseUrl}/api/data/students?${searchParams.toString()}`);
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      total: data.total || 0,
      page: data.page || 1,
      totalPages: data.totalPages || 1,
      count: data.count || 0,
      data: data.data || [],
      message: data.message,
    };
  } catch (err: any) {
    return {
      success: false,
      total: 0,
      page: 1,
      totalPages: 1,
      count: 0,
      data: [],
      message: err.message || "Failed to load students",
    };
  }
};

/**
 * Fetch aggregate student statistics
 */
export const getStudentStatsApi = async (): Promise<GetStatsResponse> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/data/stats`);
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      stats: data.stats,
      message: data.message,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Failed to load student statistics",
    };
  }
};

/**
 * Delete a student record by ID or GR Number
 */
export const deleteStudentApi = async (id: string): Promise<{ success: boolean; message: string }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/data/students/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Student deleted" : "Failed to delete student"),
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while deleting student.",
    };
  }
};

/**
 * Update an existing student record
 */
export const updateStudentApi = async (
  id: string,
  payload: Partial<StudentPayload>
): Promise<{ success: boolean; message: string; data?: any }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/data/students/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Student updated" : "Failed to update student"),
      data: data.data,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while updating student.",
    };
  }
};

/**
 * Batch delete multiple student records
 */
export const batchDeleteStudentsApi = async (
  ids: string[]
): Promise<{ success: boolean; message: string; deletedCount?: number }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/data/students/batch-delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Students deleted" : "Failed batch deletion"),
      deletedCount: data.deletedCount,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while batch deleting students.",
    };
  }
};

/**
 * Toggle student status (Rule 7: Active vs. Left repository)
 */
export const toggleStudentStatusApi = async (
  id: string,
  status: "Active" | "Left"
): Promise<{ success: boolean; message: string; data?: any }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/data/students/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Student status updated" : "Failed to toggle status"),
      data: data.data,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while toggling student status.",
    };
  }
};

/**
 * Fetch comprehensive Student Fee Ledger (Section 5 View 3)
 */
export const getStudentLedgerApi = async (
  idOrGr: string
): Promise<{ success: boolean; message?: string; data?: any }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/data/students/${encodeURIComponent(idOrGr)}/ledger`);
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message,
      data: data.data,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while fetching student ledger.",
    };
  }
};
