import express, {} from "express";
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
import { securityHeadersMiddleware, createRateLimiter, requireApiAuth, ensureDbConnection, notFoundHandler, globalErrorHandler, } from "./middleware/security.middleware.js";
dotenv.config();
const app = express();
app.disable("x-powered-by");
// Parse allowed CORS origins from env (comma-separated)
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
app.use(securityHeadersMiddleware);
app.use(cors({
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
            }
            else {
                callback(new Error("CORS origin not allowed"));
            }
            return;
        }
        // In local development without ALLOWED_ORIGINS, allow localhost origins only
        if (!process.env.VERCEL &&
            /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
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
        "Idempotency-Key",
    ],
}));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
// Public health probe (no DB details or sensitive data exposed)
app.get("/", (_req, res) => {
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
// Student routes
app.use("/api/data", uploadDataRouter);
// Fee structure routes
app.use("/api/fee", uploadFeeRouter);
// Fee voucher and billing routes
app.use("/api/vouchers", voucherRouter);
// System Audit Trail & Security routes
app.use("/api/audit", auditRouter);
// Teacher Record System routes
app.use("/api/teachers", teacherRouter);
// Daily & Monthly Attendance routes (Teachers)
app.use("/api/attendance", attendanceRouter);
// Daily & Monthly Student Attendance routes
app.use("/api/student-attendance", studentAttendanceRouter);
// Account Management & Ledger routes (Salaries, Dues, Expenses)
app.use("/api/accounts", accountRouter);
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
//# sourceMappingURL=index.js.map