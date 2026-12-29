import type { UserRole } from "./auth";

export interface RoleMeta {
  label: string;
  homeRoute: string;
  badgeClass: string;
  description: string;
}

export const ROLE_META: Record<UserRole, RoleMeta> = {
  admin: {
    label: "Administrator",
    homeRoute: "/",
    badgeClass: "bg-slate-900 text-white border-slate-800",
    description: "Full access to all school modules, financial controls, audit logs, and user accounts.",
  },
  cashier: {
    label: "Cashier",
    homeRoute: "/vouchers",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
    description: "Fee voucher generation, fee collection, class fee structures, accounts, and student fee ledgers.",
  },
  teacher: {
    label: "Teacher",
    homeRoute: "/attendance",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
    description: "Daily and monthly student class attendance roll call and read-only student roster.",
  },
  student: {
    label: "Student",
    homeRoute: "/student-portal",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    description: "Student self-service portal for fee statement lookup and official class fee schedule.",
  },
  staff: {
    label: "Staff",
    homeRoute: "/students",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
    description: "Student admissions management and daily attendance operations.",
  },
};

export function normalizeRole(role: unknown): UserRole {
  if (
    role === "admin" ||
    role === "cashier" ||
    role === "teacher" ||
    role === "student" ||
    role === "staff"
  ) {
    return role;
  }
  return "staff";
}

export function getRoleHomeRoute(role: unknown): string {
  return ROLE_META[normalizeRole(role)].homeRoute;
}

/**
 * Page-level route authorization matrix.
 * Checked in both Next.js Edge middleware and UI navigation components.
 */
const PAGE_ROLE_RULES: Array<{ match: (pathname: string) => boolean; roles: readonly UserRole[] }> = [
  // Executive dashboard (Admin only)
  { match: (p) => p === "/", roles: ["admin"] },

  // Dedicated Student self-service portal
  { match: (p) => p === "/student-portal" || p.startsWith("/student-portal/"), roles: ["student", "admin"] },

  // Dedicated Admin user management & approvals
  { match: (p) => p === "/admin" || p.startsWith("/admin/"), roles: ["admin"] },

  // Audit portal (Admin only)
  { match: (p) => p === "/audit" || p.startsWith("/audit/"), roles: ["admin"] },

  // Student uploads / admissions (Admin & Staff only)
  {
    match: (p) =>
      p === "/students/upload" ||
      p.startsWith("/students/upload/") ||
      p === "/upload" ||
      p.startsWith("/upload/"),
    roles: ["admin", "staff"],
  },

  // Student roster view (Admin, Staff, Cashier read-only, Teacher read-only)
  { match: (p) => p === "/students" || p.startsWith("/students/"), roles: ["admin", "staff", "cashier", "teacher"] },

  // Fee structure upload/mutations (Admin only)
  {
    match: (p) =>
      p === "/fees/upload" ||
      p.startsWith("/fees/upload/") ||
      p === "/fee-upload" ||
      p.startsWith("/fee-upload/"),
    roles: ["admin"],
  },

  // Fee structures directory (Admin full, Cashier read-only)
  {
    match: (p) => p === "/fees" || p.startsWith("/fees/"),
    roles: ["admin", "cashier"],
  },

  // Vouchers & billing desk (Admin & Cashier)
  { match: (p) => p === "/vouchers" || p.startsWith("/vouchers/"), roles: ["admin", "cashier"] },

  // Accounts, salaries & expenses (Admin & Cashier)
  { match: (p) => p === "/accounts" || p.startsWith("/accounts/"), roles: ["admin", "cashier"] },

  // Faculty / Teachers HR registry (Admin only)
  { match: (p) => p === "/teachers" || p.startsWith("/teachers/"), roles: ["admin"] },

  // Attendance portal (Admin, Teacher [student roll call], Staff)
  { match: (p) => p === "/attendance" || p.startsWith("/attendance/"), roles: ["admin", "teacher", "staff"] },
];

export function canAccessPage(role: unknown, pathname: string): boolean {
  const normalized = normalizeRole(role);
  if (pathname === "/login") return true;

  for (const rule of PAGE_ROLE_RULES) {
    if (rule.match(pathname)) {
      return rule.roles.includes(normalized);
    }
  }

  // Fail closed on unknown protected routes for non-admin roles
  return normalized === "admin";
}

/**
 * Fine-grained BFF API proxy authorization matrix.
 * Enforces role + HTTP method + subpath restrictions before requests ever reach the backend.
 */
export function canAccessProxyEndpoint(
  role: unknown,
  topSegment: string,
  subPath: string,
  method: string,
  boundGrNumber?: string | null
): boolean {
  const normalized = normalizeRole(role);
  const upperMethod = method.toUpperCase();
  const isRead = upperMethod === "GET" || upperMethod === "HEAD";
  const cleanSub = subPath.replace(/^\/+|\/+$/g, "").toLowerCase();

  if (normalized === "admin") {
    return true;
  }

  switch (normalized) {
    case "cashier":
      // Vouchers: Cashier can view, generate, create single, and collect — Admin ONLY reverses/deletes
      if (topSegment === "vouchers") {
        if (isRead) return true;
        if (upperMethod === "POST") {
          return (
            cleanSub === "generate" ||
            cleanSub === "create-single" ||
            cleanSub === "collect"
          );
        }
        return false;
      }
      // Fee structures: Cashier is read-only reference (Admin ONLY edits/uploads/deletes)
      if (topSegment === "fee") {
        return isRead && (cleanSub === "list" || cleanSub === "stats");
      }
      // Accounts: Cashier can view overview/salaries/expenses, disburse approved salaries, add/pay expenses
      // Admin ONLY generates payroll slips or deletes expenses
      if (topSegment === "accounts") {
        if (isRead) return true;
        if (upperMethod === "POST") {
          if (cleanSub === "expenses") return true;
          if (/^expenses\/[^/]+\/pay$/i.test(cleanSub)) return true;
          if (/^salaries\/[^/]+\/disburse$/i.test(cleanSub)) return true;
        }
        return false;
      }
      // Cashiers can read student records, stats, and fee ledgers, but cannot mutate student master data
      if (topSegment === "data" && isRead) {
        return (
          cleanSub === "students" ||
          cleanSub === "stats" ||
          /^students\/[^/]+\/ledger$/i.test(cleanSub)
        );
      }
      return false;

    case "teacher":
      // Teachers can mark and view student attendance, and view student roster/stats ONLY (NO fee ledgers, NO /data/fee/*)
      if (topSegment === "student-attendance") {
        return true;
      }
      if (topSegment === "data" && isRead) {
        return cleanSub === "students" || cleanSub === "stats";
      }
      return false;

    case "student": {
      // Students can ONLY view their own bound GR number fee ledger, own monthly attendance, and official class fee list
      if (topSegment === "data" && isRead) {
        const match = /^students\/([^/]+)\/ledger$/i.exec(subPath.replace(/^\/+|\/+$/g, ""));
        if (!match || !match[1]) return false;
        const bound = typeof boundGrNumber === "string" ? boundGrNumber.trim() : "";
        if (!bound) return false;
        let requestedGr = "";
        try {
          requestedGr = decodeURIComponent(match[1]).trim();
        } catch {
          return false;
        }
        return requestedGr.toLowerCase() === bound.toLowerCase();
      }
      if (topSegment === "student-attendance" && isRead && cleanSub === "monthly-summary") {
        return typeof boundGrNumber === "string" && boundGrNumber.trim().length > 0;
      }
      if (topSegment === "fee" && isRead && (cleanSub === "list" || cleanSub === "stats")) {
        return true;
      }
      return false;
    }

    case "staff":
      // Staff handles student admissions/lifecycle and dual attendance (NO student fee ledgers, NO /data/fee/* aliases)
      if (topSegment === "data") {
        if (/^students\/[^/]+\/ledger$/i.test(cleanSub)) return false;
        if (/^fee(\/|$)/i.test(cleanSub)) return false;
        return true;
      }
      if (topSegment === "student-attendance" || topSegment === "attendance") {
        return true;
      }
      return false;

    default:
      return false;
  }
}

export function canMutateStudents(role: unknown): boolean {
  const normalized = normalizeRole(role);
  return normalized === "admin" || normalized === "staff";
}

export function canViewStudentFinancials(role: unknown): boolean {
  const normalized = normalizeRole(role);
  return normalized === "admin" || normalized === "staff" || normalized === "cashier";
}

export function canExportStudents(role: unknown): boolean {
  const normalized = normalizeRole(role);
  return normalized === "admin" || normalized === "staff";
}

export function canMutateFees(role: unknown): boolean {
  return normalizeRole(role) === "admin";
}

export function canManageVoucherDestructive(role: unknown): boolean {
  return normalizeRole(role) === "admin";
}

export function canManageExecutiveAccounts(role: unknown): boolean {
  return normalizeRole(role) === "admin";
}
