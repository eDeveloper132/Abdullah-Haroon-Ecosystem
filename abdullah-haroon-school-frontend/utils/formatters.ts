/**
 * Formatting, timezone-safe date parsing, HTML escaping, and numeric parsing helpers
 */

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Current date string (YYYY-MM-DD) in Pakistan Standard Time (Asia/Karachi)
 */
export const getKarachiDateString = (date: Date = new Date()): string => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

/**
 * Current month string (YYYY-MM) in Pakistan Standard Time (Asia/Karachi)
 */
export const getKarachiMonthString = (date: Date = new Date()): string => {
  return getKarachiDateString(date).slice(0, 7);
};

/**
 * Escape HTML special characters before injecting untrusted values into printable HTML.
 */
export const escapeHtml = (value: unknown): string => {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

/**
 * Timezone-safe date formatter for Excel cells, ISO strings, and DD/MM/YYYY inputs.
 * Prevents the UTC+5 1-day backward shift caused by calling .toISOString() on local-midnight Dates.
 */
export const formatDateValue = (val: any): string => {
  if (!val) return "";
  if (val instanceof Date && !isNaN(val.getTime())) {
    return `${val.getFullYear()}-${pad2(val.getMonth() + 1)}-${pad2(val.getDate())}`;
  }
  if (typeof val === "number") {
    // Reject non-serial years like 2024
    if (val < 20000 || val > 80000) return "";
    const utcDays = Math.floor(val - 25569);
    const date = new Date(utcDays * 86400 * 1000);
    return isNaN(date.getTime())
      ? ""
      : `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return "";

    // Already YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

    // Explicit DD/MM/YYYY or DD-MM-YYYY (common in Pakistan)
    const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
    if (dmy) {
      const day = Number(dmy[1]);
      const month = Number(dmy[2]);
      const year = Number(dmy[3]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return `${year}-${pad2(month)}-${pad2(day)}`;
      }
    }

    const parsed = new Date(trimmed);
    if (isNaN(parsed.getTime())) return "";
    return `${parsed.getFullYear()}-${pad2(parsed.getMonth() + 1)}-${pad2(parsed.getDate())}`;
  }
  return "";
};

export const formatCurrency = (val: number | undefined | null): string => {
  if (val === undefined || val === null || isNaN(val)) return "Rs. 0";
  return `Rs. ${Number(val).toLocaleString()}`;
};

/**
 * Safely parses numeric and currency strings (e.g. "Rs. 1,500" -> 1500, NOT 0.15).
 */
export const parseNumberValue = (val: any, fallback: number = 0): number => {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "number") return Number.isFinite(val) ? val : fallback;
  if (typeof val === "string") {
    const withoutCommas = val.replace(/,/g, "").trim();
    const match = /-?\d+(?:\.\d+)?/.exec(withoutCommas);
    if (!match) return fallback;
    const num = Number(match[0]);
    return Number.isFinite(num) ? num : fallback;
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
