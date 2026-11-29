import type {
  TeacherRecord,
  TeacherStatsData,
  TeachersResponse,
} from "../../types/teacher";

const getBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    return process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/+$/, "");
  }
  return "https://abdullah-haroon-school-backend.vercel.app";
};

export const getTeachersApi = async (params: {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  designation?: string;
} = {}): Promise<TeachersResponse> => {
  const baseUrl = getBaseUrl();
  const query = new URLSearchParams();

  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.q) query.set("q", params.q);
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.designation && params.designation !== "all") query.set("designation", params.designation);

  try {
    const res = await fetch(`${baseUrl}/api/teachers?${query.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    console.error("Failed to fetch teachers:", err);
    return {
      success: false,
      data: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
      count: 0,
    };
  }
};

export const getTeacherStatsApi = async (): Promise<{ success: boolean; stats: TeacherStatsData | null }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/teachers/stats`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("Failed to load teacher stats:", err);
    return { success: false, stats: null };
  }
};

export const createTeacherApi = async (
  payload: Partial<TeacherRecord>
): Promise<{ success: boolean; message: string; data?: TeacherRecord }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/teachers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to create teacher" };
  }
};

export const batchCreateTeachersApi = async (
  teachers: Array<Partial<TeacherRecord>>
): Promise<{ success: boolean; message: string; count?: number; createdCount?: number; updatedCount?: number }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/teachers/batch`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teachers }),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to batch upload teachers" };
  }
};

export const updateTeacherApi = async (
  idOrTeacherId: string,
  updates: Partial<TeacherRecord>
): Promise<{ success: boolean; message: string; data?: TeacherRecord }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/teachers/${idOrTeacherId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to update teacher" };
  }
};

export const toggleTeacherStatusApi = async (
  idOrTeacherId: string,
  targetStatus: "Active" | "Left"
): Promise<{ success: boolean; message: string; data?: TeacherRecord }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/teachers/${idOrTeacherId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: targetStatus }),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to change status" };
  }
};

export const deleteTeacherApi = async (
  idOrTeacherId: string
): Promise<{ success: boolean; message: string }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/teachers/${idOrTeacherId}`, {
      method: "DELETE",
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to delete teacher" };
  }
};
