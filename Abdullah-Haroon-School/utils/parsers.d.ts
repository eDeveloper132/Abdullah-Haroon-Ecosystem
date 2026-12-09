/**
 * Safe parsing, pagination, timezone, and normalization utilities
 */
export declare const escapeRegex: (str: string) => string;
export declare const normalizeGrNumber: (value: unknown) => string;
export declare const isValidBillingMonth: (value: unknown) => value is string;
export declare const parsePagination: (pageRaw: unknown, limitRaw: unknown, defaultLimit?: number, maxLimit?: number) => {
    page: number;
    limit: number;
    skip: number;
};
export declare const parseBoolean: (value: unknown) => boolean;
export declare const parseDate: (value: unknown) => Date | null;
export declare const parseEndOfDayDate: (value: unknown) => Date | null;
/**
 * Helper to parse numbers safely from strings, numbers, or currency representations
 * (e.g. "Rs. 1,500", "PKR 2,500.50", 1500).
 * Strips currency prefixes cleanly so periods in "Rs." do NOT corrupt decimals.
 */
export declare const parseNumber: (val: unknown, fallback?: number) => number;
/**
 * Canonical Asia/Karachi (PKT, UTC+5) date & time formatting helper.
 * Prevents midnight UTC/local splits on Vercel serverless containers.
 */
export declare const getKarachiDateTimeParts: (date?: Date) => {
    dateStr: string;
    timeStr: string;
    yearMonth: string;
    billingMonth: string;
};
//# sourceMappingURL=parsers.d.ts.map