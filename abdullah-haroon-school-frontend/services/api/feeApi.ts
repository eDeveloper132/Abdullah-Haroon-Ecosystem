import type { FeePayload } from "../../types/fee";
import type { UploadApiResponse, GetFeeStructuresResponse, GetFeeStatsResponse } from "../../types/api";

const getBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    return process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/+$/, "");
  }
  return "https://abdullah-haroon-school-backend.vercel.app";
};

/**
 * Send single fee structure payload to backend
 */
export const uploadFeeApi = async (payload: FeePayload): Promise<UploadApiResponse> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/fee/upload`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Fee structure saved" : "Failed to save fee structure"),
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
 * Fetch list of fee structures with optional pagination and search
 */
export const getFeeStructuresApi = async (params: {
  page?: number;
  limit?: number;
  q?: string;
} = {}): Promise<GetFeeStructuresResponse> => {
  const baseUrl = getBaseUrl();
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.q) searchParams.set("q", params.q);

  try {
    const res = await fetch(`${baseUrl}/api/fee/list?${searchParams.toString()}`);
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      total: data.total || data.count || 0,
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
      message: err.message || "Failed to load fee structures",
    };
  }
};

/**
 * Fetch aggregate fee statistics
 */
export const getFeeStatsApi = async (): Promise<GetFeeStatsResponse> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/fee/stats`);
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      stats: data.stats,
      message: data.message,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Failed to load fee statistics",
    };
  }
};

/**
 * Delete a fee structure by ID or class name
 */
export const deleteFeeStructureApi = async (id: string): Promise<{ success: boolean; message: string }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/fee/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Fee structure deleted" : "Failed to delete fee structure"),
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while deleting fee structure.",
    };
  }
};

/**
 * Update a class fee structure
 */
export const updateFeeStructureApi = async (
  id: string,
  payload: Partial<FeePayload>
): Promise<{ success: boolean; message: string; data?: any }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/fee/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Fee structure updated" : "Failed to update fee structure"),
      data: data.data,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while updating fee structure.",
    };
  }
};

/**
 * Batch delete multiple fee structures
 */
export const batchDeleteFeeStructuresApi = async (
  ids: string[]
): Promise<{ success: boolean; message: string; deletedCount?: number }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/fee/batch-delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Fee structures deleted" : "Failed batch deletion"),
      deletedCount: data.deletedCount,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while batch deleting fee structures.",
    };
  }
};
