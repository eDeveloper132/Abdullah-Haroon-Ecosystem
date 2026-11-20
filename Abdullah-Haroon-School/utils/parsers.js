/**
 * Safe parsing and normalization utilities
 */
// Helper to escape regex special characters for MongoDB queries
export const escapeRegex = (str) => {
    if (!str)
        return "";
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
        // Excel serial date conversion: days since Dec 30, 1899
        const utcDays = Math.floor(value - 25569);
        const utcValue = utcDays * 86400;
        const dateInfo = new Date(utcValue * 1000);
        return isNaN(dateInfo.getTime()) ? null : dateInfo;
    }
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed)
            return null;
        const parsed = new Date(trimmed);
        return isNaN(parsed.getTime()) ? null : parsed;
    }
    return null;
};
// Helper to parse numbers safely from strings, numbers, or currency representations (e.g. "Rs. 1,500")
export const parseNumber = (val, fallback = 0) => {
    if (val === undefined || val === null || val === "")
        return fallback;
    if (typeof val === "number")
        return isNaN(val) ? fallback : val;
    if (typeof val === "string") {
        const clean = val.replace(/[^0-9.-]/g, "").trim();
        if (!clean)
            return fallback;
        const num = parseFloat(clean);
        return isNaN(num) ? fallback : num;
    }
    return fallback;
};
//# sourceMappingURL=parsers.js.map