import type {
  AuditLogsResponse,
  AuditStatsData,
  IntegrityCheckResult,
} from "../../types/audit";

const getBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    return process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/+$/, "");
  }
  return "https://abdullah-haroon-school-backend.vercel.app";
};

export interface FetchAuditLogsParams {
  category?: string;
  action?: string;
  operator?: string;
  q?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
}

/**
 * Fetch paginated audit trail logs
 */
export const getAuditLogsApi = async (
  params: FetchAuditLogsParams = {}
): Promise<AuditLogsResponse> => {
  const baseUrl = getBaseUrl();
  const query = new URLSearchParams();

  if (params.category && params.category !== "all") query.set("category", params.category);
  if (params.action && params.action !== "all") query.set("action", params.action);
  if (params.operator && params.operator !== "all") query.set("operator", params.operator);
  if (params.q) query.set("q", params.q);
  if (params.from_date) query.set("from_date", params.from_date);
  if (params.to_date) query.set("to_date", params.to_date);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  try {
    const res = await fetch(`${baseUrl}/api/audit/logs?${query.toString()}`);
    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}`);
    }
    const data = await res.json();
    return data;
  } catch (err: any) {
    console.error("Failed to fetch audit logs:", err);
    return {
      success: false,
      data: [],
      total: 0,
      page: 1,
      totalPages: 1,
      count: 0,
      categories: [],
      actions: [],
      operators: [],
    };
  }
};

/**
 * Fetch executive audit summary & KPI statistics
 */
export const getAuditStatsApi = async (): Promise<{ success: boolean; stats: AuditStatsData | null; message?: string }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/audit/stats`);
    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}`);
    }
    const data = await res.json();
    return {
      success: true,
      stats: data.stats || null,
    };
  } catch (err: any) {
    console.error("Failed to fetch audit stats:", err);
    return {
      success: false,
      stats: null,
      message: err.message || "Failed to load audit statistics",
    };
  }
};

/**
 * Trigger sequential integrity verification for vouchers and receipts
 */
export const verifyAuditIntegrityApi = async (): Promise<{ success: boolean; result: IntegrityCheckResult | null; message?: string }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/audit/verify`);
    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}`);
    }
    const data = await res.json();
    return {
      success: true,
      result: data.result || null,
    };
  } catch (err: any) {
    console.error("Failed to run integrity verification:", err);
    return {
      success: false,
      result: null,
      message: err.message || "Integrity verification check failed",
    };
  }
};
