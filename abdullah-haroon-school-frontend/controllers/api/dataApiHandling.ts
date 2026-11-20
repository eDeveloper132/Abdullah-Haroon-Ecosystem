export interface StudentPayload {
  gr_number: string;
  student_name: string;
  father_name: string;
  class_name: string;
  section?: string;
  student_type?: string;
  fee_exempt?: boolean | string;
  status?: string;
  admission_date?: string | Date | null;
}

export interface FeePayload {
  class_name: string;
  monthly_tuition_fee: number;
  admission_fee: number;
  due_day_of_month: number;
  late_fee_amount: number;
  student_type?: string;
  fee_exempt?: boolean | string;
  status?: string;
  admission_date?: string | Date | null;
}

export interface UploadApiResponse {
  success: boolean;
  message: string;
  action?: "created" | "updated" | "skipped";
  skipped?: boolean;
  isDuplicate?: boolean;
  data?: any;
  error?: string;
}

export interface StudentRecord extends StudentPayload {
  _id: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeeStructureRecord extends FeePayload {
  _id: string;
  createdAt: string;
  updatedAt: string;
}

export interface GetStudentsResponse {
  success: boolean;
  total: number;
  page: number;
  totalPages: number;
  count: number;
  data: StudentRecord[];
  message?: string;
}

export interface GetFeeStructuresResponse {
  success: boolean;
  count: number;
  data: FeeStructureRecord[];
  message?: string;
}

// Read URL from NEXT_PUBLIC_BACKEND_URL (browser) or fallback
const getBackendUrl = (): string => {
  const url =
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.BACKEND_URL ||
    "https://abdullah-haroon-school-backend.vercel.app";
  // Trim trailing slash
  return url.replace(/\/+$/, "");
};

/**
 * Sends a single student's data to the backend upload endpoint.
 * This is called sequentially (one-by-one) for each row from the Excel file.
 */
export const sendStudentApi = async (
  student: StudentPayload
): Promise<UploadApiResponse> => {
  const baseUrl = getBackendUrl();
  const endpoint = `${baseUrl}/api/data/upload`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(student),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: data.message || `Request failed with status ${response.status}`,
        error: data.message || `HTTP ${response.status}`,
      };
    }

    return {
      success: data.success !== undefined ? data.success : true,
      message: data.message || "Student saved successfully",
      action: data.action,
      data: data.data,
    };
  } catch (error: any) {
    console.error("Error sending student data to backend:", error);
    return {
      success: false,
      message: error.message || "Network error. Could not connect to backend server.",
      error: error.message || "Network connection error",
    };
  }
};

/**
 * Sends a single class fee structure's data to the backend fee upload endpoint.
 * Called sequentially (one-by-one) for each fee row from the Excel file.
 */
export const sendFeeApi = async (
  fee: FeePayload
): Promise<UploadApiResponse> => {
  const baseUrl = getBackendUrl();
  const endpoint = `${baseUrl}/api/fee/upload`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(fee),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: data.message || `Request failed with status ${response.status}`,
        error: data.message || `HTTP ${response.status}`,
      };
    }

    return {
      success: data.success !== undefined ? data.success : true,
      message: data.message || "Fee structure saved successfully",
      action: data.action,
      data: data.data,
    };
  } catch (error: any) {
    console.error("Error sending fee data to backend:", error);
    return {
      success: false,
      message: error.message || "Network error. Could not connect to backend server.",
      error: error.message || "Network connection error",
    };
  }
};

/**
 * Fetches saved students from backend with search, filtering, and pagination.
 */
export const getStudentsApi = async (params?: {
  q?: string;
  class_name?: string;
  section?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<GetStudentsResponse> => {
  const baseUrl = getBackendUrl();
  const query = new URLSearchParams();

  if (params?.q) query.set("q", params.q);
  if (params?.class_name) query.set("class_name", params.class_name);
  if (params?.section) query.set("section", params.section);
  if (params?.status) query.set("status", params.status);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));

  const url = `${baseUrl}/api/data/students?${query.toString()}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        total: 0,
        page: 1,
        totalPages: 0,
        count: 0,
        data: [],
        message: data.message || `Error ${response.status}`,
      };
    }

    return data;
  } catch (error: any) {
    console.error("Error fetching students:", error);
    return {
      success: false,
      total: 0,
      page: 1,
      totalPages: 0,
      count: 0,
      data: [],
      message: error.message || "Failed to load students.",
    };
  }
};

/**
 * Fetches saved class fee structures from backend.
 */
export const getFeeStructuresApi = async (params?: {
  q?: string;
}): Promise<GetFeeStructuresResponse> => {
  const baseUrl = getBackendUrl();
  const query = new URLSearchParams();

  if (params?.q) query.set("q", params.q);

  const url = `${baseUrl}/api/fee/list?${query.toString()}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        count: 0,
        data: [],
        message: data.message || `Error ${response.status}`,
      };
    }

    return data;
  } catch (error: any) {
    console.error("Error fetching fee structures:", error);
    return {
      success: false,
      count: 0,
      data: [],
      message: error.message || "Failed to load fee structures.",
    };
  }
};

/**
 * Fetches high-level statistics about fee structures.
 */
export const getFeeStatsApi = async (): Promise<{
  success: boolean;
  stats?: {
    totalClasses: number;
    avgMonthlyTuition: number;
    totalMonthlyTuitionSum: number;
    totalAdmissionFeeSum: number;
  };
  message?: string;
}> => {
  const baseUrl = getBackendUrl();
  try {
    const response = await fetch(`${baseUrl}/api/fee/stats`, {
      cache: "no-store",
    });
    return await response.json();
  } catch (error: any) {
    return {
      success: false,
      message: error.message || "Could not fetch fee stats.",
    };
  }
};

/**
 * Fetches high-level statistics about uploaded students.
 */
export const getStudentStatsApi = async (): Promise<{
  success: boolean;
  stats?: {
    total: number;
    active: number;
    feeExempt: number;
    totalClasses: number;
    classes: string[];
  };
  message?: string;
}> => {
  const baseUrl = getBackendUrl();
  try {
    const response = await fetch(`${baseUrl}/api/data/stats`, {
      cache: "no-store",
    });
    return await response.json();
  } catch (error: any) {
    return {
      success: false,
      message: error.message || "Could not fetch stats.",
    };
  }
};
