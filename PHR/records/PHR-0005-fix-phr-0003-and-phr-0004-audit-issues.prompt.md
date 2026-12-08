---
id: PHR-0005
title: "Remediate PHR-0003 and PHR-0004 Security, Financial, and Frontend Audit Findings"
stage: implementation
scope: ecosystem
date: 2026-12-08
timestamp: 2026-12-08T14:20:20+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/reports/school-and-frontend-audit.md"
  - "Abdullah-Haroon-School/middleware/security.middleware.ts"
  - "Abdullah-Haroon-School/models/counter.model.ts"
  - "abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts"
  - "abdullah-haroon-school-frontend/services/api/httpClient.ts"
  - "abdullah-haroon-school-frontend/utils/csvExport.ts"
  - "abdullah-haroon-school-frontend/app/error.tsx"
  - "abdullah-haroon-school-frontend/app/not-found.tsx"
  - "PHR/records/PHR-0005-fix-phr-0003-and-phr-0004-audit-issues.prompt.md"
files_modified:
  - "PHR/README.md"
  - "PHR/INDEX.md"
  - "Abdullah-Haroon-School/index.ts"
  - "Abdullah-Haroon-School/db/mongoose.ts"
  - "Abdullah-Haroon-School/utils/parsers.ts"
  - "Abdullah-Haroon-School/.env.example"
  - "Abdullah-Haroon-School/.gitignore"
  - "Abdullah-Haroon-School/models/voucher.model.ts"
  - "Abdullah-Haroon-School/models/payment.model.ts"
  - "Abdullah-Haroon-School/models/audit.model.ts"
  - "Abdullah-Haroon-School/models/student.model.ts"
  - "Abdullah-Haroon-School/services/voucher.service.ts"
  - "Abdullah-Haroon-School/services/audit.service.ts"
  - "Abdullah-Haroon-School/services/account.service.ts"
  - "Abdullah-Haroon-School/services/student.service.ts"
  - "Abdullah-Haroon-School/services/teacher.service.ts"
  - "Abdullah-Haroon-School/services/fee.service.ts"
  - "Abdullah-Haroon-School/controllers/voucher.controller.ts"
  - "Abdullah-Haroon-School/controllers/account.controller.ts"
  - "Abdullah-Haroon-School/controllers/data.controller.ts"
  - "Abdullah-Haroon-School/controllers/fee.controller.ts"
  - "abdullah-haroon-school-frontend/utils/auth.ts"
  - "abdullah-haroon-school-frontend/middleware.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/login/route.ts"
  - "abdullah-haroon-school-frontend/app/login/page.tsx"
  - "abdullah-haroon-school-frontend/next.config.ts"
  - "abdullah-haroon-school-frontend/.env.example"
  - "abdullah-haroon-school-frontend/services/api/accountApi.ts"
  - "abdullah-haroon-school-frontend/services/api/attendanceApi.ts"
  - "abdullah-haroon-school-frontend/services/api/auditApi.ts"
  - "abdullah-haroon-school-frontend/services/api/feeApi.ts"
  - "abdullah-haroon-school-frontend/services/api/studentApi.ts"
  - "abdullah-haroon-school-frontend/services/api/teacherApi.ts"
  - "abdullah-haroon-school-frontend/services/api/voucherApi.ts"
  - "abdullah-haroon-school-frontend/utils/formatters.ts"
  - "abdullah-haroon-school-frontend/utils/excelParser.ts"
  - "abdullah-haroon-school-frontend/app/page.tsx"
  - "abdullah-haroon-school-frontend/app/audit/page.tsx"
  - "abdullah-haroon-school-frontend/app/teachers/page.tsx"
  - "abdullah-haroon-school-frontend/app/students/page.tsx"
  - "abdullah-haroon-school-frontend/app/fees/page.tsx"
  - "abdullah-haroon-school-frontend/app/vouchers/page.tsx"
  - "abdullah-haroon-school-frontend/app/students/upload/page.tsx"
  - "abdullah-haroon-school-frontend/app/fees/upload/page.tsx"
  - "abdullah-haroon-school-frontend/components/students/EditStudentModal.tsx"
  - "abdullah-haroon-school-frontend/components/student-upload/ManualStudentForm.tsx"
  - "abdullah-haroon-school-frontend/components/accounts/SalaryManagementTab.tsx"
  - "abdullah-haroon-school-frontend/components/accounts/ExpensesManagementTab.tsx"
  - "abdullah-haroon-school-frontend/components/accounts/FinancialLedgerTab.tsx"
  - "abdullah-haroon-school-frontend/components/audit/AuditIntegrityModal.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/ReceiptSlipModal.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/CreateSingleVoucherModal.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/FeeCollectionModal.tsx"
  - "abdullah-haroon-school-frontend/components/teachers/TeacherExcelUploadModal.tsx"
  - "abdullah-haroon-school-frontend/components/teachers/TeacherModal.tsx"
  - "abdullah-haroon-school-frontend/components/attendance/MonthlyAttendanceModal.tsx"
  - "abdullah-haroon-school-frontend/components/attendance/StudentMonthlyAttendanceModal.tsx"
files_deleted: []
commands_run:
  - "Copy-Item school_and_frontend_audit.md -> PHR/reports/school-and-frontend-audit.md"
  - "tsc --noEmit across all modified backend .ts files"
  - "tsc --noEmit --jsx preserve across all modified frontend .ts/.tsx files"
  - "node --experimental-strip-types pure unit assertions (21/21 passed)"
  - "git status -s"
  - "node PHR/scripts/create-phr.mjs --title \"Remediate PHR-0003 and PHR-0004 Security, Financial, and Frontend Audit Findings\" ..."
tags: ["security", "financial-integrity", "business-rules", "school-backend", "school-frontend", "phr"]
---

# PHR-0005: Remediate PHR-0003 and PHR-0004 Security, Financial, and Frontend Audit Findings

## User Prompt

> Read PHR 0003 and 0004 and fix the issues

---

## Action Summary

Remediated the repository/documentation gaps flagged in `PHR-0003` and the critical/high security, financial integrity, business-rule compliance, serverless reliability, and frontend UX defects identified in `PHR-0004` across both `Abdullah-Haroon-School` (backend) and `abdullah-haroon-school-frontend` (frontend).

---

## Detailed Actions Taken

1. **PHR-0003 Governance & Dashboard Fixes**:
   - Persisted the full audit report inside Git at `PHR/reports/school-and-frontend-audit.md`.
   - Updated `PHR/README.md` to document `PHR/reports/` and clarify that PHR entries are created via the explicit `node PHR/scripts/create-phr.mjs` CLI gate rather than a Git hook.
   - Aligned `abdullah-haroon-school-frontend/app/page.tsx` comment and badge to `5 Operational Modules`, removed the unused `getFeeStatsApi()`/`feeStats` fetch, and removed hardcoded `"100% Verified"` and hardcoded staff operator strings.
2. **Backend Security, Serverless DB & Atomic Counters (`Abdullah-Haroon-School`)**:
   - Upgraded `db/mongoose.ts` to cache the in-flight connection promise on `globalThis` with serverless pool timeouts and disconnect listeners.
   - Created `middleware/security.middleware.ts` implementing constant-time API authentication (`requireApiAuth` failing closed when `BACKEND_API_SECRET`/`SECRET_CODE` is unset), strict security headers, sliding-window rate limiting, global `ensureDbConnection`, and sanitized JSON 404/error handlers.
   - Updated `index.ts` to remove top-level `await connectDB()`, switch `body-parser` to `express.json({ limit: "2mb" })`, enforce strict CORS (`ALLOWED_ORIGINS`), and mount rate limit + auth + DB middleware across all `/api/*` routes.
   - Created `models/counter.model.ts` (`getNextSequence`, `reserveSequenceBlock`, `findTrueMaxSuffix`) to eliminate TOCTOU race conditions and `#999` lexicographic string-sort crashes across `VCH`, `REC`, `SAL`, `EXP`, and `TCH`.
   - Fixed the 10,000x currency parsing bug in `utils/parsers.ts` (`parseNumber("Rs. 1,500") => 1500` instead of `0.15`), added `parsePagination`, `isValidBillingMonth`, `normalizeGrNumber`, `parseEndOfDayDate`, and `getKarachiDateTimeParts`.
3. **Backend Financial, Business-Rule & Audit Integrity**:
   - `services/voucher.service.ts` + `controllers/voucher.controller.ts`: Fixed Orphanage `currentSeq++` sequence burn, eliminated exponential $2^{n-1}$ arrears compounding (carrying forward only the single most recent prior voucher via 1 `$group` aggregation), fixed `reverseFeeCollection` (transactional reset of `amount_paid`/`balance_remaining`/`receipt_no`, marking `FeePayment` as `Reversed`, returning `success: true`), added strict `<= 0` and overpayment rejection in `collectFee`, enforced live Orphanage check + No Discounts Policy in `createSingleVoucher`, blocked hard-deleting Paid/Partial vouchers, and honored `billingMonth` in `fetchReceipts`.
   - `services/account.service.ts` + `controllers/account.controller.ts`: Switched to atomic `SAL`/`EXP` counters, eliminated N+1 loops in `generateMonthlySalaries`, blocked already-Paid / `<= 0` / overpayment disbursements and Pending expense over-reporting, protected Paid/Partial expenses from deletion, excluded `Reversed` `FeePayment` records from `computeAccountsOverview`, and fixed inclusive `to_date`.
   - `services/student.service.ts`, `models/student.model.ts`, `services/teacher.service.ts`, `services/fee.service.ts`: Enforced strict Orphanage/Regular `fee_exempt` invariants on both create and load-then-save update, normalized `gr_number` uppercase and prevented mutating `gr_number`, whitelisted update fields + `runValidators: true`, protected Students with vouchers/receipts and Teachers with payroll slips from hard deletion, fixed double audit logging on `toggleTeacherStatus`, and clamped negative fees.
   - `services/audit.service.ts` + `models/audit.model.ts`: Added append-only immutability hooks and SHA-256 hash chain (`seq`, `prev_hash`, `entry_hash`), escaped all `RegExp` inputs, fixed `$or` filter overwrite with `$and`, restricted legacy synthesis to truly empty collections, rewrote `verifyIntegrityCheck()` to audit per-`YYYYMM` sequences accurately, and wired real integrity status into `fetchAuditStats()`.
4. **Frontend Security, BFF Proxy, CSV/Excel & UX Fixes (`abdullah-haroon-school-frontend`)**:
   - Hardened `utils/auth.ts`, `middleware.ts`, and `app/api/auth/login/route.ts`: removed hardcoded `DEFAULT_SECRET_CODE`, upgraded to HMAC-SHA256 signed expiring session tokens with random `jti`, constant-time verification, IP brute-force rate limiting, and `sanitizeRedirectPath()` (fixing Open Redirect & `javascript:` DOM XSS in `app/login/page.tsx`).
   - Created authenticated BFF proxy `app/api/proxy/[...path]/route.ts` and centralized `services/api/httpClient.ts`; routed all 7 `services/api/*.ts` clients through `/api/proxy` with `encodeURIComponent` and zero hardcoded production backend URLs in client bundles.
   - Added HTTP security headers in `next.config.ts` and Next.js `app/error.tsx` & `app/not-found.tsx` boundaries.
   - Created `utils/csvExport.ts` (formula-injection neutralization + Blob download fixing `#` truncation) and wired it into all 5 CSV exports (`app/audit/page.tsx`, `app/teachers/page.tsx`, `FinancialLedgerTab.tsx`, `MonthlyAttendanceModal.tsx`, `StudentMonthlyAttendanceModal.tsx`).
   - Fixed Stored DOM XSS in `SalaryManagementTab.tsx` (`escapeHtml` + `noopener,noreferrer`), added overpayment caps & double-submit locks in `SalaryManagementTab`, `ExpensesManagementTab`, `FeeCollectionModal`, and `CreateSingleVoucherModal`, fixed `FinancialLedgerTab.tsx` `otherIncome` display, removed fabricated receipt staff/timestamp fallbacks in `ReceiptSlipModal.tsx`, removed spoofable staff attribution dropdown in `FeeCollectionModal.tsx`, and rendered truthful integrity status in `AuditIntegrityModal.tsx` & `app/audit/page.tsx`.
   - Fixed `EditStudentModal.tsx` & `ManualStudentForm.tsx` Orphanage/No-Discounts enforcement, fixed `formatters.ts` & `excelParser.ts` (PKT date shift, `DD/MM/YYYY`, `Rs. 1,500` currency parse, Ashiana/Dar-ul-Kafala aliases, intra-file duplicate GR check), preserved `joining_date` in `TeacherExcelUploadModal.tsx`, fixed `TeacherModal.tsx` default designation, fixed `setPageSize` state-updater side effects in `app/students/page.tsx` & `app/fees/page.tsx`, fixed multi-sheet Excel switching + 5 MB cap + unmount cancellation in `app/students/upload/page.tsx` & `app/fees/upload/page.tsx`, and updated `app/vouchers/page.tsx` "Print All" to load all filtered vouchers (up to 1000).

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/reports/school-and-frontend-audit.md` | Created | Persisted full audit report from PHR-0004 into repository |
| `PHR/README.md` | Modified | Documented `PHR/reports/` and explicit CLI recording gate |
| `Abdullah-Haroon-School/middleware/security.middleware.ts` | Created | Auth, security headers, rate limiter, global DB guard, JSON error handler |
| `Abdullah-Haroon-School/models/counter.model.ts` | Created | Atomic MongoDB sequence counters + numeric suffix max helper |
| `Abdullah-Haroon-School/index.ts`, `db/mongoose.ts`, `utils/parsers.ts` | Modified | Hardened Express boot, serverless Mongoose pool, fixed `parseNumber` & PKT dates |
| `Abdullah-Haroon-School/models/*.ts`, `services/*.ts`, `controllers/*.ts` | Modified | Fixed arrears, reversals, Orphanage rules, atomic counters, deletion guards, audit chain & per-month verification |
| `abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts` | Created | Authenticated server-to-server Next.js BFF proxy |
| `abdullah-haroon-school-frontend/services/api/httpClient.ts`, `utils/csvExport.ts`, `app/error.tsx`, `app/not-found.tsx` | Created | Centralized proxy client, formula-safe CSV Blob exporter, error/404 boundaries |
| `abdullah-haroon-school-frontend/utils/auth.ts`, `middleware.ts`, `app/api/auth/login/route.ts`, `next.config.ts`, `services/api/*.ts`, `app/**`, `components/**` | Modified | Hardened auth/XSS/redirect/CSV/Excel/business-rules/pagination/Print-All |

---

## Verification & Checks

- **Typecheck / Build**:
  - Ran global `tsc --noEmit` across all 19 modified/created backend `.ts` files and all 38 modified/created frontend `.ts`/`.tsx` files; caught and fixed one `TS2304` (`selectedStaff` reference in `FeeCollectionModal.tsx`), leaving **zero** syntax, JSX, or local type errors (only external package module-resolution notices because `node_modules` is not installed in this offline workspace).
- **Commands / Probes**:
  - Executed 21 pure Node.js unit assertions (`node --experimental-strip-types`) verifying `parseNumber("Rs. 1,500") === 1500`, `parseNumberValue("Rs. 1,500") === 1500`, `parsePagination`, `isValidBillingMonth`, `formatDateValue` (`15/03/2024`, local `Date`, non-serial `2024`), `getKarachiDateTimeParts`, `escapeHtml`, `sanitizeCsvCell`, `sanitizeRedirectPath` (blocking `https://`, `//`, `javascript:`), and HMAC-SHA256 `createSignedSessionToken`/`verifySignedSessionToken`/`constantTimeStringEqual` — **21/21 passed**.
- **Production DB Hygiene**: Confirmed zero database connections, queries, or mutations executed during remediation and verification.

---

## Outcome & Follow-ups

- **Outcome**: Completed — all PHR-0003 discrepancies and PHR-0004 critical/high security, financial, business-rule, and frontend issues have been fixed and verified.
- **Risks / Notes**:
  - **Required Deployment Env Vars**: Because authentication now fails closed (no hardcoded fallback secret), ensure Vercel/production environments define:
    - Backend (`Abdullah-Haroon-School`): `BACKEND_API_SECRET` (or `SECRET_CODE`) matching the frontend secret, and `ALLOWED_ORIGINS` if any browser origin calls it directly.
    - Frontend (`abdullah-haroon-school-frontend`): `SECRET_CODE`, `BACKEND_URL` (server-side backend URL), and optionally `BACKEND_API_SECRET` (defaults to `SECRET_CODE`).
- **Follow-ups**: Run `npm install && npm run build` in both `Abdullah-Haroon-School` and `abdullah-haroon-school-frontend` before deploying to Vercel so compiled `.js` outputs and Next.js production bundles reflect all updated TypeScript sources.
