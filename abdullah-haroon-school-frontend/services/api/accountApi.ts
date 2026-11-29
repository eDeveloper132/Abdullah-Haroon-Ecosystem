import type {
  AccountsOverviewData,
  SalariesResponse,
  ExpensesResponse,
  SalaryRecord,
  ExpenseRecord,
} from "../../types/account";

const getBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    return process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/+$/, "");
  }
  return "https://abdullah-haroon-school-backend.vercel.app";
};

export const getAccountsOverviewApi = async (): Promise<{
  success: boolean;
  overview: AccountsOverviewData | null;
}> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/accounts/overview`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    console.error("Failed to load accounts overview:", err);
    return { success: false, overview: null };
  }
};

export const generateMonthlySalariesApi = async (
  month: string
): Promise<{ success: boolean; message: string; generatedCount?: number }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/accounts/salaries/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month }),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to generate monthly payroll" };
  }
};

export const getSalariesApi = async (params: {
  month?: string;
  status?: string;
  teacher_id?: string;
  q?: string;
  page?: number;
  limit?: number;
} = {}): Promise<SalariesResponse> => {
  const baseUrl = getBaseUrl();
  const query = new URLSearchParams();

  if (params.month && params.month !== "all") query.set("month", params.month);
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.teacher_id) query.set("teacher_id", params.teacher_id);
  if (params.q) query.set("q", params.q);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  try {
    const res = await fetch(`${baseUrl}/api/accounts/salaries?${query.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    console.error("Failed to fetch salaries:", err);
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

export const disburseSalaryApi = async (
  idOrSlipNo: string,
  payload: {
    amount_paid: number;
    payment_method?: "Cash" | "Bank Transfer" | "Cheque";
    reference_no?: string;
    notes?: string;
  }
): Promise<{ success: boolean; message: string; data?: SalaryRecord }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/accounts/salaries/${idOrSlipNo}/disburse`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to disburse salary" };
  }
};

export const createExpenseApi = async (
  payload: Partial<ExpenseRecord>
): Promise<{ success: boolean; message: string; data?: ExpenseRecord }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/accounts/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to record expense" };
  }
};

export const getExpensesApi = async (params: {
  category?: string;
  status?: string;
  expense_type?: string;
  q?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
} = {}): Promise<ExpensesResponse> => {
  const baseUrl = getBaseUrl();
  const query = new URLSearchParams();

  if (params.category && params.category !== "all") query.set("category", params.category);
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.expense_type && params.expense_type !== "all") query.set("expense_type", params.expense_type);
  if (params.q) query.set("q", params.q);
  if (params.from_date) query.set("from_date", params.from_date);
  if (params.to_date) query.set("to_date", params.to_date);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  try {
    const res = await fetch(`${baseUrl}/api/accounts/expenses?${query.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    console.error("Failed to fetch expenses:", err);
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

export const payExpenseDueApi = async (
  id: string,
  payload: {
    amount_paid: number;
    payment_method?: "Cash" | "Bank Transfer" | "Cheque";
    notes?: string;
  }
): Promise<{ success: boolean; message: string; data?: ExpenseRecord }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/accounts/expenses/${id}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to pay expense due" };
  }
};

export const deleteExpenseApi = async (
  id: string
): Promise<{ success: boolean; message: string }> => {
  const baseUrl = getBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/accounts/expenses/${id}`, {
      method: "DELETE",
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to delete expense" };
  }
};
