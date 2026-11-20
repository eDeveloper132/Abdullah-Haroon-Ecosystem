/**
 * Formatting and parsing helper functions
 */

export const formatDateValue = (val: any): string => {
  if (!val) return "";
  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().split("T")[0];
  }
  if (typeof val === "number") {
    // Excel serial date to JS date (days since Dec 30, 1899)
    const utcDays = Math.floor(val - 25569);
    const date = new Date(utcDays * 86400 * 1000);
    return isNaN(date.getTime()) ? "" : date.toISOString().split("T")[0];
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return "";
    const parsed = new Date(trimmed);
    return isNaN(parsed.getTime()) ? trimmed : parsed.toISOString().split("T")[0];
  }
  return String(val);
};

export const formatCurrency = (val: number | undefined | null): string => {
  if (val === undefined || val === null || isNaN(val)) return "Rs. 0";
  return `Rs. ${Number(val).toLocaleString()}`;
};

export const parseNumberValue = (val: any, fallback: number = 0): number => {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "number") return isNaN(val) ? fallback : val;
  if (typeof val === "string") {
    const clean = val.replace(/[^0-9.-]/g, "").trim();
    if (!clean) return fallback;
    const num = parseFloat(clean);
    return isNaN(num) ? fallback : num;
  }
  return fallback;
};

export const parseBooleanValue = (val: any): boolean => {
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val === 1;
  if (typeof val === "string") {
    const s = val.trim().toLowerCase();
    return ["yes", "true", "1", "exempt", "free", "y"].includes(s);
  }
  return false;
};
