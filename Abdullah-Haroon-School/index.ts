import express, { type Request, type Response } from "express";
import cors from "cors";
import chalk from "chalk";
import dotenv from "dotenv";
import uploadDataRouter from "./routes/data.route.js";
import uploadFeeRouter from "./routes/fee.route.js";
import voucherRouter from "./routes/voucher.route.js";
import auditRouter from "./routes/audit.route.js";
import teacherRouter from "./routes/teacher.route.js";
import attendanceRouter from "./routes/attendance.route.js";
import studentAttendanceRouter from "./routes/student-attendance.route.js";
import accountRouter from "./routes/account.route.js";
import authRouter from "./routes/auth.route.js";
import {
  securityHeadersMiddleware,
  createRateLimiter,
  requireApiAuth,
  requireActiveOperator,
  requireRole,
  requireRoleByMethod,
  ensureDbConnection,
  notFoundHandler,
  globalErrorHandler,
} from "./middleware/security.middleware.js";

dotenv.config();

const app = express();
app.disable("x-powered-by");

// Parse allowed CORS origins from env (comma-separated)
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(securityHeadersMiddleware);
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server requests (Next.js BFF proxy has no Origin header)
      if (!origin) {
        callback(null, true);
        return;
      }
      // If ALLOWED_ORIGINS is explicitly set, enforce strict origin allowlist
      if (allowedOrigins.length > 0) {
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error("CORS origin not allowed"));
        }
        return;
      }
      // In local development without ALLOWED_ORIGINS, allow localhost origins only
      if (
        !process.env.VERCEL &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
      ) {
        callback(null, true);
        return;
      }
      callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-API-Key",
      "X-Operator-Id",
      "X-Operator-Name",
      "X-Operator-Role",
      "Idempotency-Key",
    ],
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// Public health probe (no DB details or sensitive data exposed)
app.get("/", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "abdullah-haroon-school-backend" });
});

// Account authentication routes (protected server-to-server via BACKEND_API_SECRET + stricter rate limit)
app.use("/api/auth", createRateLimiter(30, 60_000));
app.use("/api/auth", requireApiAuth);
app.use("/api/auth", ensureDbConnection);
app.use("/api/auth", authRouter);

// Protect all /api/* routes with rate limiting, authentication, and DB connection middleware
app.use("/api", createRateLimiter(300, 60_000));
app.use("/api", requireApiAuth);
app.use("/api", ensureDbConnection);

// Student routes:
// - Admin: full access
// - Staff: admissions & lifecycle mutations, NO fee ledgers and NO /api/data/fee/* aliases
// - Cashier: GET students, stats, and student fee ledgers only (no mutations)
// - Teacher: GET /students and /stats ONLY (academic fields stripped server-side; NO ledgers, NO /fee/*)
// - Student: GET own bound /students/:gr/ledger ONLY
app.use(
  "/api/data",
  requireActiveOperator,
  requireRoleByMethod(
    ["admin", "staff", "cashier", "teacher", "student"],
    ["admin", "staff"],
    (req) => {
      const role = req.operator?.role;
      if (role === "student") {
        const match = /^\/students\/([^/]+)\/ledger\/?$/i.exec(req.path);
        if (!match || !match[1]) return false;
        const boundGr = (req.operator?.gr_number || "").trim();
        if (!boundGr) return false;
        let requestedGr = "";
        try {
          requestedGr = decodeURIComponent(match[1]).trim();
        } catch {
          return false;
        }
        return requestedGr.toLowerCase() === boundGr.toLowerCase();
      }
      if (role === "teacher") {
        return /^\/(students|stats)\/?$/i.test(req.path);
      }
      if (role === "staff") {
        if (/^\/students\/[^/]+\/ledger\/?$/i.test(req.path)) return false;
        if (/^\/fee(\/|$)/i.test(req.path)) return false;
      }
      return true;
    }
  ),
  uploadDataRouter
);

// Fee structure routes (Admin full; Cashier & Student GET /list or /stats only)
app.use(
  "/api/fee",
  requireActiveOperator,
  requireRoleByMethod(
    ["admin", "cashier", "student"],
    ["admin"],
    (req) => {
      if (req.operator?.role === "student" || req.operator?.role === "cashier") {
        return /^\/(list|stats)\/?$/i.test(req.path);
      }
      return true;
    }
  ),
  uploadFeeRouter
);

// Fee voucher and billing routes (Admin & Cashier)
app.use(
  "/api/vouchers",
  requireActiveOperator,
  requireRole("admin", "cashier"),
  voucherRouter
);

// System Audit Trail & Security routes (Admin only)
app.use(
  "/api/audit",
  requireActiveOperator,
  requireRole("admin"),
  auditRouter
);

// Teacher Record System routes (Admin only)
app.use(
  "/api/teachers",
  requireActiveOperator,
  requireRole("admin"),
  teacherRouter
);

// Daily & Monthly Attendance routes — Faculty (Admin & Staff only)
app.use(
  "/api/attendance",
  requireActiveOperator,
  requireRole("admin", "staff"),
  attendanceRouter
);

// Daily & Monthly Student Attendance routes (Admin, Teacher, Staff full; Student GET own /monthly-summary only)
app.use(
  "/api/student-attendance",
  requireActiveOperator,
  requireRoleByMethod(
    ["admin", "teacher", "staff", "student"],
    ["admin", "teacher", "staff"],
    (req) => {
      if (req.operator?.role === "student") {
        return (
          /^\/monthly-summary\/?$/i.test(req.path) &&
          Boolean((req.operator.gr_number || "").trim())
        );
      }
      return true;
    }
  ),
  studentAttendanceRouter
);

// Account Management & Ledger routes — Salaries, Dues, Expenses (Admin & Cashier)
app.use(
  "/api/accounts",
  requireActiveOperator,
  requireRole("admin", "cashier"),
  accountRouter
);

// Global JSON 404 & sanitized error handler
app.use(notFoundHandler);
app.use(globalErrorHandler);

const PORT = process.env.PORT || 3500;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(chalk.green(`Server is running on port ${PORT}`));
  });
}

export default app;
