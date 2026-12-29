import type {
  FeeVoucherRecord,
  VoucherMode,
  VoucherStatsData,
  VoucherGenerationResult,
  CollectFeePayload,
  CollectFeeResponse,
  StudentPendingMonthsResponse,
} from "../../types/voucher";

import { PROXY_API_BASE } from "./httpClient";

const getBaseUrl = (): string => PROXY_API_BASE;

/**
 * Step 3: Trigger One-Click Bulk Monthly Voucher Generation
 */
export const generateVouchersApi = async (params: {
  billingMonth?: string;
  voucher_mode?: VoucherMode;
  dueDayOverride?: number;
  userId?: string;
} = {}): Promise<{ success: boolean; message: string; result?: VoucherGenerationResult }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/vouchers/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    return data;
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Failed to generate monthly vouchers.",
    };
  }
};

/**
 * Step 4: Fetch list of vouchers (sorted for printing or review)
 */
export const getVouchersApi = async (params: {
  billingMonth?: string;
  class_name?: string;
  section?: string;
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{
  success: boolean;
  data: FeeVoucherRecord[];
  total: number;
  page: number;
  totalPages: number;
  count: number;
  message?: string;
}> => {
  const baseUrl = getBaseUrl();
  const searchParams = new URLSearchParams();
  if (params.billingMonth) searchParams.set("billingMonth", params.billingMonth);
  if (params.class_name && params.class_name !== "all") searchParams.set("class_name", params.class_name);
  if (params.section && params.section !== "all") searchParams.set("section", params.section);
  if (params.status && params.status !== "all") searchParams.set("status", params.status);
  if (params.q) searchParams.set("q", params.q);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));

  try {
    const res = await fetch(`${baseUrl}/api/vouchers/list?${searchParams.toString()}`);
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      data: data.data || [],
      total: data.total || 0,
      page: data.page || 1,
      totalPages: data.totalPages || 1,
      count: data.count || 0,
      message: data.message,
    };
  } catch (err: any) {
    return {
      success: false,
      data: [],
      total: 0,
      page: 1,
      totalPages: 1,
      count: 0,
      message: err.message || "Failed to load vouchers.",
    };
  }
};

/**
 * Step 5: Collect fee and generate digital receipt
 */
export const collectFeeApi = async (payload: CollectFeePayload): Promise<CollectFeeResponse> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/vouchers/collect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    return data;
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while collecting fee payment.",
    };
  }
};

/**
 * Fetch voucher statistics
 */
export const getVoucherStatsApi = async (
  billingMonth?: string
): Promise<{ success: boolean; stats?: VoucherStatsData; message?: string }> => {
  const baseUrl = getBaseUrl();
  const url = billingMonth
    ? `${baseUrl}/api/vouchers/stats?billingMonth=${encodeURIComponent(billingMonth)}`
    : `${baseUrl}/api/vouchers/stats`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    return data;
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Failed to load voucher statistics.",
    };
  }
};

/**
 * Delete a voucher record by ID or voucher number
 */
export const deleteVoucherApi = async (id: string): Promise<{ success: boolean; message: string }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/vouchers/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Voucher deleted" : "Failed to delete voucher"),
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while deleting voucher.",
    };
  }
};

/**
 * Batch delete multiple voucher records
 */
export const batchDeleteVouchersApi = async (
  ids: string[]
): Promise<{ success: boolean; message: string; deletedCount?: number }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/vouchers/batch-delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      message: data.message || (res.ok ? "Vouchers deleted" : "Failed batch deletion"),
      deletedCount: data.deletedCount,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while batch deleting vouchers.",
    };
  }
};

/**
 * Reverse fee collection (Cashier refund / reversal)
 */
export const reverseFeeApi = async (payload: {
  target: string;
  operatorId?: string;
  reason?: string;
}): Promise<{ success: boolean; message: string; voucher?: FeeVoucherRecord }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/vouchers/reverse`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    return data;
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while reversing fee collection.",
    };
  }
};

/**
 * Manually create a single voucher
 */
export const createSingleVoucherApi = async (payload: {
  gr_number: string;
  billing_month: string;
  voucher_mode?: VoucherMode;
  pending_months?: string[];
  due_date?: string;
  base_fee?: number;
  late_fee_amount?: number;
  notes?: string;
  userId?: string;
}): Promise<{ success: boolean; message: string; voucher?: FeeVoucherRecord }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/vouchers/create-single`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    return data;
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while creating single voucher.",
    };
  }
};

/**
 * Read-only preview of a student's pending/paid months for single month-only or gross voucher issuance
 */
export const getStudentPendingMonthsApi = async (
  grNumber: string
): Promise<StudentPendingMonthsResponse> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(
      `${baseUrl}/api/vouchers/pending-months?gr_number=${encodeURIComponent(grNumber.trim())}`,
      { cache: "no-store" }
    );
    const data = await res.json();
    return data;
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Failed to load student pending months.",
    };
  }
};

/**
 * Fetch paid receipts list
 */
export const getReceiptsApi = async (params: {
  page?: number;
  limit?: number;
  q?: string;
  billingMonth?: string;
} = {}): Promise<{
  success: boolean;
  data: FeeVoucherRecord[];
  total: number;
  page: number;
  totalPages: number;
  count: number;
  message?: string;
}> => {
  const baseUrl = getBaseUrl();
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.q) searchParams.set("q", params.q);
  if (params.billingMonth) searchParams.set("billingMonth", params.billingMonth);

  try {
    const res = await fetch(`${baseUrl}/api/vouchers/receipts?${searchParams.toString()}`);
    const data = await res.json();
    return {
      success: res.ok && data.success !== false,
      data: data.data || [],
      total: data.total || 0,
      page: data.page || 1,
      totalPages: data.totalPages || 1,
      count: data.count || 0,
      message: data.message,
    };
  } catch (err: any) {
    return {
      success: false,
      data: [],
      total: 0,
      page: 1,
      totalPages: 1,
      count: 0,
      message: err.message || "Failed to load receipts.",
    };
  }
};
