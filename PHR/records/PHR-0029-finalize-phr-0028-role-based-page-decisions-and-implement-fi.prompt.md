---
id: PHR-0029
title: "Finalize PHR-0028 Role-Based Page Decisions and Implement Financial Separation of Duties Teacher Privacy and Student Self-Service"
stage: implementation
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T16:28:28+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0029-finalize-phr-0028-role-based-page-decisions-and-implement-fi.prompt.md"
files_modified:
  - "Abdullah-Haroon-School/controllers/account.controller.ts"
  - "Abdullah-Haroon-School/controllers/account.controller.js"
  - "Abdullah-Haroon-School/controllers/account.controller.js.map"
  - "Abdullah-Haroon-School/controllers/account.controller.d.ts"
  - "Abdullah-Haroon-School/controllers/account.controller.d.ts.map"
  - "Abdullah-Haroon-School/controllers/data.controller.ts"
  - "Abdullah-Haroon-School/controllers/data.controller.js"
  - "Abdullah-Haroon-School/controllers/data.controller.js.map"
  - "Abdullah-Haroon-School/controllers/data.controller.d.ts"
  - "Abdullah-Haroon-School/controllers/data.controller.d.ts.map"
  - "Abdullah-Haroon-School/controllers/student-attendance.controller.ts"
  - "Abdullah-Haroon-School/controllers/student-attendance.controller.js"
  - "Abdullah-Haroon-School/controllers/student-attendance.controller.js.map"
  - "Abdullah-Haroon-School/controllers/student-attendance.controller.d.ts"
  - "Abdullah-Haroon-School/controllers/student-attendance.controller.d.ts.map"
  - "Abdullah-Haroon-School/index.ts"
  - "Abdullah-Haroon-School/index.js"
  - "Abdullah-Haroon-School/index.js.map"
  - "Abdullah-Haroon-School/index.d.ts.map"
  - "Abdullah-Haroon-School/middleware/security.middleware.ts"
  - "Abdullah-Haroon-School/middleware/security.middleware.js"
  - "Abdullah-Haroon-School/middleware/security.middleware.js.map"
  - "Abdullah-Haroon-School/middleware/security.middleware.d.ts.map"
  - "Abdullah-Haroon-School/routes/account.route.ts"
  - "Abdullah-Haroon-School/routes/account.route.js"
  - "Abdullah-Haroon-School/routes/account.route.js.map"
  - "Abdullah-Haroon-School/routes/account.route.d.ts.map"
  - "Abdullah-Haroon-School/routes/fee.route.ts"
  - "Abdullah-Haroon-School/routes/fee.route.js"
  - "Abdullah-Haroon-School/routes/fee.route.js.map"
  - "Abdullah-Haroon-School/routes/fee.route.d.ts.map"
  - "Abdullah-Haroon-School/routes/voucher.route.ts"
  - "Abdullah-Haroon-School/routes/voucher.route.js"
  - "Abdullah-Haroon-School/routes/voucher.route.js.map"
  - "Abdullah-Haroon-School/routes/voucher.route.d.ts.map"
  - "abdullah-haroon-school-frontend/utils/rbac.ts"
  - "abdullah-haroon-school-frontend/app/accounts/page.tsx"
  - "abdullah-haroon-school-frontend/app/fees/page.tsx"
  - "abdullah-haroon-school-frontend/app/student-portal/page.tsx"
  - "abdullah-haroon-school-frontend/app/students/page.tsx"
  - "abdullah-haroon-school-frontend/app/vouchers/page.tsx"
  - "abdullah-haroon-school-frontend/components/accounts/AccountsStatsCards.tsx"
  - "abdullah-haroon-school-frontend/components/accounts/ExpensesManagementTab.tsx"
  - "abdullah-haroon-school-frontend/components/accounts/SalaryManagementTab.tsx"
  - "abdullah-haroon-school-frontend/components/fee-upload/FeeDatabaseView.tsx"
  - "abdullah-haroon-school-frontend/components/student-upload/StudentDatabaseView.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/ReceiptsTable.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/VoucherTable.tsx"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "node --experimental-strip-types -e \"...PHR-0028 separation-of-duties and privacy assertions...\""
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Finalize PHR-0028 Role-Based Page Decisions and Implement Financial Separation of Duties Teacher Privacy and Student Self-Service\" --stage implementation --scope ecosystem --actor \"Antigravity\" --tags \"rbac,separation-of-duties,privacy,student-portal,audit,implementation\" --prompt \"read phr 0028. Answer recommendation by yourself all these questions and add informations make a part of plan. After completing the plan start implementing.\""
tags: ["rbac", "separation-of-duties", "privacy", "student-portal", "audit", "implementation"]
---

# PHR-0029: Finalize PHR-0028 Role-Based Page Decisions and Implement Financial Separation of Duties Teacher Privacy and Student Self-Service

## User Prompt

> read phr 0028. Answer recommendation by yourself all these questions and add informations make a part of plan. After completing the plan start implementing.

---

## Action Summary

Answered all 22 Critical, Architectural, Security/Privacy, and Implementation questions raised in `PHR-0028`, incorporated every decision into the finalized Role-Based Page Design Plan (`role_page_design_blueprint.md`), and executed the full **server-first** implementation across backend Express guards, Next.js BFF/RBAC policies, and role-scoped desktop + mobile UI components:

1. **Priority 1 — Financial Separation of Duties (Admin vs. Cashier)**:
   - `/vouchers`: Restricted `POST /reverse`, `POST /batch-delete`, and `DELETE /:id` to `admin` only (Express + BFF + desktop/mobile drawer UI); Cashier retains append-only billing (`generate`, `create-single`, `collect`, `list`, `receipts`, `stats`).
   - `/fees` & `/fees/upload`: Made `/fees` read-only for `cashier` (`GET /list`, `GET /stats` only) and blocked `/fees/upload`, `/fee-upload`, and all fee structure writes (`POST`, `PUT`, `DELETE`) for `cashier` across Middleware, Navbar, BFF, Express, and UI.
   - `/accounts`: Restricted `POST /salaries/generate` and `DELETE /expenses/:id` to `admin` only; redacted `netOperatingBalance` and executive `incomes` server-side in `GET /api/accounts/overview` for `cashier`; hid `Cash Flow & Statements` tab, `Net Treasury Balance` card, `Total Incomes` card, `Generate Payroll` button, and `Delete Expense` actions from `cashier`.
2. **Priority 2 — Teacher Financial Privacy & Export Governance**:
   - Server-side (`data.controller.ts`): Stripped `monthly_fee`, `student_type`, and `fee_exempt` from `GET /api/data/students`, ignored `student_type` query filter, and stripped `feeExempt` from `GET /api/data/stats` when `req.operator?.role === "teacher"`.
   - Frontend (`/students` + `StudentDatabaseView.tsx`): Hid `Category`, `Monthly Fee`, `Category` filter dropdown, `Orphanage (Fee Exempt)` KPI card, and mobile drawer financial cards from Teachers; disabled/hid student master Excel export for Teachers and Cashiers.
3. **Priority 3 — Bound Student Self-Service Portal Enhancements & Failed-Auth Audit Trail**:
   - Enabled `GET /api/student-attendance/monthly-summary` for `student` accounts strictly bound server-side to `req.operator.gr_number` (ignoring query parameters and returning `403` if unbound).
   - Enhanced `/student-portal` with **My Monthly Attendance Summary** (month picker + Present/Absent/Late/Leave + attendance %) and **Print Latest 3-Part Fee Voucher** rendered directly from the student's bound fee ledger (`Voucher3PartStrip`) with zero broad `/api/vouchers` exposure.
   - Added non-blocking `ACCESS_DENIED_ROLE` security audit logging in Express `requireRole` and `requireRoleByMethod` (`security.middleware.ts`).

---

## Detailed Actions Taken

1. **Plan Completion**: Appended Section 4 (all 22 PHR-0028 Q&A decisions) and Section 5 (server-first implementation plan) to `role_page_design_blueprint.md`.
2. **Backend Enforcement (Server First)**:
   - Updated `middleware/security.middleware.ts` to record `ACCESS_DENIED_ROLE` security audit events on `403` role denials.
   - Updated `routes/voucher.route.ts`, `routes/fee.route.ts`, `routes/account.route.ts`, and `index.ts` with Admin-only guards on reversals, voucher deletions, fee writes, payroll slip generation, and expense deletions, plus bound-GR student access to `GET /api/student-attendance/monthly-summary`.
   - Updated `controllers/account.controller.ts` to redact executive treasury fields (`netOperatingBalance: null`, `incomes.restricted: true`) for `cashier`.
   - Updated `controllers/data.controller.ts` to strip `monthly_fee`, `student_type`, `fee_exempt`, and `feeExempt` server-side for `teacher`.
   - Updated `controllers/student-attendance.controller.ts` to force `grNumber = req.operator.gr_number` for `student` monthly attendance queries.
3. **Frontend RBAC & Role-Scoped UI (Desktop + Mobile Drawers)**:
   - Updated `utils/rbac.ts` (`canAccessPage`, `canAccessProxyEndpoint`, `canViewStudentFinancials`, `canExportStudents`, `canMutateFees`, `canManageVoucherDestructive`, `canManageExecutiveAccounts`).
   - Updated `app/students/page.tsx` and `components/student-upload/StudentDatabaseView.tsx` (`hideFinancials`, `canExport`).
   - Updated `app/fees/page.tsx` and `components/fee-upload/FeeDatabaseView.tsx` (`readOnly` for Cashier).
   - Updated `app/vouchers/page.tsx`, `components/vouchers/VoucherTable.tsx`, and `components/vouchers/ReceiptsTable.tsx` (Admin-only delete/batch-delete/reverse).
   - Updated `app/accounts/page.tsx`, `components/accounts/AccountsStatsCards.tsx`, `components/accounts/SalaryManagementTab.tsx`, and `components/accounts/ExpensesManagementTab.tsx` (Cashier operational view vs. Admin executive treasury).
   - Updated `app/student-portal/page.tsx` with bound monthly attendance summary and bound 3-part latest voucher print preview.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/middleware/security.middleware.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Added `ACCESS_DENIED_ROLE` audit logging on role `403` denials |
| `Abdullah-Haroon-School/routes/voucher.route.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Guarded `POST /reverse`, `POST /batch-delete`, `DELETE /:id` with `requireRole("admin")` |
| `Abdullah-Haroon-School/routes/fee.route.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Guarded `POST /upload`, `POST /batch-delete`, `PUT /:id`, `DELETE /:id` with `requireRole("admin")` |
| `Abdullah-Haroon-School/routes/account.route.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Guarded `POST /salaries/generate` and `DELETE /expenses/:id` with `requireRole("admin")` |
| `Abdullah-Haroon-School/controllers/account.controller.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Redacted `netOperatingBalance` and executive `incomes` for `cashier` in `getAccountsOverviewHandler` |
| `Abdullah-Haroon-School/controllers/data.controller.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Stripped `monthly_fee`, `student_type`, `fee_exempt`, and `feeExempt` server-side for `teacher` |
| `Abdullah-Haroon-School/controllers/student-attendance.controller.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Forced `grNumber = req.operator.gr_number` for `student` monthly attendance queries |
| `Abdullah-Haroon-School/index.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Restricted `/api/fee` writes to `admin` and allowed bound `student` `GET /api/student-attendance/monthly-summary` |
| `abdullah-haroon-school-frontend/utils/rbac.ts` | Modified | Mirrored all Cashier/Admin/Teacher/Student rules and exported capability helpers |
| `abdullah-haroon-school-frontend/app/students/page.tsx` & `components/student-upload/StudentDatabaseView.tsx` | Modified | Hid financial/orphanage fields for Teachers and disabled Excel export for Teachers & Cashiers |
| `abdullah-haroon-school-frontend/app/fees/page.tsx` & `components/fee-upload/FeeDatabaseView.tsx` | Modified | Enforced read-only Class Fee Structures UI for Cashiers (desktop + mobile drawer) |
| `abdullah-haroon-school-frontend/app/vouchers/page.tsx`, `components/vouchers/VoucherTable.tsx`, `components/vouchers/ReceiptsTable.tsx` | Modified | Hid delete, batch-delete, checkboxes, and payment reversal controls from Cashiers (desktop + mobile drawer) |
| `abdullah-haroon-school-frontend/app/accounts/page.tsx`, `AccountsStatsCards.tsx`, `SalaryManagementTab.tsx`, `ExpensesManagementTab.tsx` | Modified | Hid executive cash flow statement, net treasury balance, payroll generation, and expense delete from Cashiers |
| `abdullah-haroon-school-frontend/app/student-portal/page.tsx` | Modified | Added bound Monthly Attendance Summary and bound Latest 3-Part Fee Voucher print view |
| `PHR/records/PHR-0029-finalize-phr-0028-role-based-page-decisions-and-implement-fi.prompt.md` | Created | Recorded PHR-0028 decision finalization and full server-first implementation |
| `PHR/INDEX.md` | Modified | Indexed `PHR-0029` |

---

## Verification & Checks

- **Backend Build (`npm run build --prefix "Abdullah-Haroon-School"`)**: Passed (`tsc` exit code 0).
- **Frontend Typecheck (`npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit`)**: Passed (exit code 0).
- **Frontend Production Build (`npm run build --prefix "abdullah-haroon-school-frontend"`)**: Passed (`next build --webpack` exit code 0, 25/25 routes compiled cleanly).
- **RBAC, Separation-of-Duties & Privacy Assertions (`node --experimental-strip-types`)**: Passed (`PHR_0028_IMPLEMENTATION_ASSERTIONS_PASSED`), verifying Cashier voucher/fee/accounts restrictions, Teacher financial privacy & export blocks, and bound Student monthly attendance access.
- **Production DB Hygiene**: Confirmed zero database writes, zero sample records inserted, and zero production student/fee/voucher/user records mutated.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: None. Deploy the updated `Abdullah-Haroon-School` backend (or run it locally on port `3500` with `BACKEND_URL=http://localhost:3500`) alongside the updated frontend so all server-side guards, redactions, and `/api/auth/session` are active end-to-end.
- **Follow-ups**: Optional Phase 2 enhancement: add `teacher_id` self-service binding so teachers can view their own personal attendance and payslips.
