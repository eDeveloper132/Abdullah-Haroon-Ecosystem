/**
 * Safe parsing, pagination, timezone, and normalization utilities
 */
// Helper to escape regex special characters for MongoDB queries (prevents ReDoS)
export const escapeRegex = (str) => {
    if (!str)
        return "";
    return String(str)
        .slice(0, 120)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};
// Normalize GR Number consistently (trimmed & uppercase)
export const normalizeGrNumber = (value) => {
    return String(value ?? "").trim().toUpperCase();
};
// Validate strict YYYY-MM billing/salary month format
export const isValidBillingMonth = (value) => {
    return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value.trim());
};
// Safe pagination parser: guards against NaN, negative limits, and DoS limits
export const parsePagination = (pageRaw, limitRaw, defaultLimit = 20, maxLimit = 100) => {
    const parsedPage = Number.parseInt(String(pageRaw ?? ""), 10);
    const parsedLimit = Number.parseInt(String(limitRaw ?? ""), 10);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const limit = Number.isFinite(parsedLimit) && parsedLimit >= 1
        ? Math.min(maxLimit, parsedLimit)
        : defaultLimit;
    return { page, limit, skip: (page - 1) * limit };
};
// Helper to parse boolean values commonly found in Excel (yes/no, true/false, 1/0, exempt)
export const parseBoolean = (value) => {
    if (typeof value === "boolean")
        return value;
    if (typeof value === "number")
        return value === 1;
    if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        return ["yes", "true", "1", "exempt", "free", "y"].includes(normalized);
    }
    return false;
};
// Helper to parse dates safely from string, Excel serial number, or Date
export const parseDate = (value) => {
    if (!value)
        return null;
    if (value instanceof Date && !isNaN(value.getTime()))
        return value;
    if (typeof value === "number") {
        // Reject obvious non-serial years like 2024
        if (value < 20000 || value > 80000)
            return null;
        const utcDays = Math.floor(value - 25569);
        const utcValue = utcDays * 86400;
        const dateInfo = new Date(utcValue * 1000);
        return isNaN(dateInfo.getTime()) ? null : dateInfo;
    }
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed)
            return null;
        // Handle DD/MM/YYYY or DD-MM-YYYY explicitly
        const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
        if (dmy) {
            const day = Number(dmy[1]);
            const month = Number(dmy[2]);
            const year = Number(dmy[3]);
            if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
                const dt = new Date(Date.UTC(year, month - 1, day));
                return isNaN(dt.getTime()) ? null : dt;
            }
        }
        const parsed = new Date(trimmed);
        return isNaN(parsed.getTime()) ? null : parsed;
    }
    return null;
};
// Parse an end-of-day UTC Date for inclusive `to_date` filters (YYYY-MM-DD -> 23:59:59.999Z)
export const parseEndOfDayDate = (value) => {
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
        const d = new Date(`${value.trim()}T23:59:59.999Z`);
        return isNaN(d.getTime()) ? null : d;
    }
    const d = parseDate(value);
    if (!d)
        return null;
    const copy = new Date(d.getTime());
    copy.setUTCHours(23, 59, 59, 999);
    return copy;
};
/**
 * Helper to parse numbers safely from strings, numbers, or currency representations
 * (e.g. "Rs. 1,500", "PKR 2,500.50", 1500).
 * Strips currency prefixes cleanly so periods in "Rs." do NOT corrupt decimals.
 */
export const parseNumber = (val, fallback = 0) => {
    if (val === undefined || val === null || val === "")
        return fallback;
    if (typeof val === "number")
        return Number.isFinite(val) ? val : fallback;
    if (typeof val === "string") {
        const withoutCommas = val.replace(/,/g, "").trim();
        const match = /-?\d+(?:\.\d+)?/.exec(withoutCommas);
        if (!match)
            return fallback;
        const num = Number(match[0]);
        return Number.isFinite(num) ? num : fallback;
    }
    return fallback;
};
/**
 * Canonical Asia/Karachi (PKT, UTC+5) date & time formatting helper.
 * Prevents midnight UTC/local splits on Vercel serverless containers.
 */
export const getKarachiDateTimeParts = (date = new Date()) => {
    const dtf = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Karachi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
    });
    const parts = dtf.formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type)?.value || "00";
    const year = get("year");
    const month = get("month");
    const day = get("day");
    const hour = get("hour") === "24" ? "00" : get("hour");
    const minute = get("minute");
    const second = get("second");
    return {
        dateStr: `${year}-${month}-${day}`,
        timeStr: `${hour}:${minute}:${second}`,
        yearMonth: `${year}${month}`,
        billingMonth: `${year}-${month}`,
    };
};
//# sourceMappingURL=parsers.js.map