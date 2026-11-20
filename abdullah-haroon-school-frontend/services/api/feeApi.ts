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
 * Fetch list of all fee structures
 */
export const getFeeStructuresApi = async (): Promise<GetFeeStructuresResponse> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/fee/list`);
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      count: data.count || 0,
      data: data.data || [],
      message: data.message,
    };
  } catch (err: any) {
    return {
      success: false,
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
