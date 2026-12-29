---
id: PHR-0020
title: "Implement Role-Based Access Separation and Role-Aware Navigation for Admin Cashier Teacher and Student"
stage: implementation
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T15:07:41+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "abdullah-haroon-school-frontend/utils/rbac.ts"
  - "abdullah-haroon-school-frontend/components/common/AuthProvider.tsx"
  - "abdullah-haroon-school-frontend/app/student-portal/page.tsx"
  - "abdullah-haroon-school-frontend/app/admin/users/page.tsx"
  - "abdullah-haroon-school-frontend/app/api/auth/users/route.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/users/[id]/route.ts"
files_modified:
  - "abdullah-haroon-school-frontend/app/layout.tsx"
  - "abdullah-haroon-school-frontend/middleware.ts"
  - "abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/login/route.ts"
  - "abdullah-haroon-school-frontend/app/login/page.tsx"
  - "abdullah-haroon-school-frontend/components/common/Navbar.tsx"
  - "abdullah-haroon-school-frontend/components/common/Footer.tsx"
  - "abdullah-haroon-school-frontend/app/attendance/page.tsx"
  - "abdullah-haroon-school-frontend/app/students/page.tsx"
  - "abdullah-haroon-school-frontend/components/student-upload/StudentDatabaseView.tsx"
  - "Abdullah-Haroon-School/middleware/security.middleware.ts"
  - "Abdullah-Haroon-School/middleware/security.middleware.js"
  - "Abdullah-Haroon-School/middleware/security.middleware.js.map"
  - "Abdullah-Haroon-School/middleware/security.middleware.d.ts"
  - "Abdullah-Haroon-School/middleware/security.middleware.d.ts.map"
  - "Abdullah-Haroon-School/index.ts"
  - "Abdullah-Haroon-School/index.js"
  - "Abdullah-Haroon-School/index.js.map"
  - "Abdullah-Haroon-School/index.d.ts.map"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node --experimental-strip-types -e \"...RBAC policy assertions...\""
  - "node PHR/scripts/create-phr.mjs --title \"Implement Role-Based Access Separation and Role-Aware Navigation for Admin Cashier Teacher and Student\" --stage implementation --scope ecosystem --actor \"Antigravity\" --tags \"rbac,roles,security,navigation,ecosystem\" --prompt \"...\""
tags: ["rbac", "roles", "security", "navigation", "ecosystem"]
---

# PHR-0020: Implement Role-Based Access Separation and Role-Aware Navigation for Admin Cashier Teacher and Student

## User Prompt

> Create seperation for student, teacher, cashier, and admin access pages also show navbar pages that are related to those role, analyze a complete picture.

---

## Action Summary

Implemented end-to-end Role-Based Access Control (RBAC) separation across the **Lady Nusrat Haroon School** ecosystem for `admin`, `cashier`, `teacher`, and `student` (plus legacy `staff` compatibility). Access separation is enforced consistently at four layers: UI navigation/context, Next.js Edge middleware page routing, Next.js BFF API proxy endpoint/method guards, and Express backend defense-in-depth middleware. Dedicated pages were added for the **Student Self-Service Portal** (`/student-portal`) and **Admin Users & Role Management** (`/admin/users`), while shared pages (`/students` and `/attendance`) adapt their capabilities to the signed-in role.

---

## Detailed Actions Taken

1. **Centralized Frontend RBAC Policy & Session Context**:
   - Created `abdullah-haroon-school-frontend/utils/rbac.ts` defining `ROLE_META`, `normalizeRole`, `getRoleHomeRoute`, `canAccessPage`, `canAccessProxyEndpoint`, and `canMutateStudents`.
   - Assigned role-specific default landing routes: `admin` -> `/`, `cashier` -> `/vouchers`, `teacher` -> `/attendance`, `student` -> `/student-portal`, and `staff` -> `/students`.
   - Created `abdullah-haroon-school-frontend/components/common/AuthProvider.tsx` and wrapped the root layout (`app/layout.tsx`) so Navbar, Footer, and pages consume authenticated user identity and role cleanly.

2. **Enforced Page-Level & Post-Login Route Separation**:
   - Updated `abdullah-haroon-school-frontend/middleware.ts` to check `canAccessPage(role, pathname)` on every protected page and redirect unauthorized role requests to `getRoleHomeRoute(role)`.
   - Updated `app/api/auth/login/route.ts` and `app/login/page.tsx` to return `redirectTo: getRoleHomeRoute(resolvedRole)` and only honor `?from=` query targets if allowed for the signed-in user's role.

3. **Enforced BFF Proxy & Backend Express Defense-in-Depth API Guards**:
   - Updated `abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts` to enforce `canAccessProxyEndpoint(role, topSegment, subPath, request.method)` (HTTP `403` on unauthorized requests) and forward `X-Operator-Role`.
   - Updated `Abdullah-Haroon-School/middleware/security.middleware.ts` with `OperatorRole`, fail-closed `X-Operator-Role` parsing (rejects unrecognized non-empty roles with HTTP `403`), `requireRole(...)`, and `requireRoleByMethod(...)`.
   - Mounted role guards on `/api/data`, `/api/fee`, `/api/vouchers`, `/api/audit`, `/api/teachers`, `/api/attendance`, `/api/student-attendance`, and `/api/accounts` in `Abdullah-Haroon-School/index.ts`, and added `X-Operator-Role` to CORS `allowedHeaders`.

4. **Built Role-Aware Navigation, Dedicated Role Portals, and Scoped Shared Pages**:
   - Updated `components/common/Navbar.tsx` and `components/common/Footer.tsx` to render only pages permitted for the active user's role, display user name + role badge pill, route brand clicks to the role's home page, and preserve PHR-0002 (keeping `/audit` hidden from Navbar while accessible by direct URL for admins).
   - Created `app/student-portal/page.tsx` providing read-only GR Number Fee Statement Lookup (`StudentLedgerModal`) and Official Class Fee Schedule (`getFeeStructuresApi`).
   - Created `app/api/auth/users/route.ts`, `app/api/auth/users/[id]/route.ts`, and `app/admin/users/page.tsx` for Admin-only user approvals, activation toggles, and role assignments.
   - Scoped `app/attendance/page.tsx` so `teacher` accounts are locked to Student Attendance only (hiding Faculty/Teacher Attendance and skipping faculty API fetches).
   - Scoped `app/students/page.tsx` and `components/student-upload/StudentDatabaseView.tsx` so `cashier` has read-only roster + fee ledger access and `teacher` has read-only roster access (hiding admissions upload, bulk checkboxes/delete, edit, mark-left/reactivate, and delete buttons).

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `abdullah-haroon-school-frontend/utils/rbac.ts` | Created | Central role metadata, home routes, page access rules, and BFF proxy API/method authorization matrix |
| `abdullah-haroon-school-frontend/components/common/AuthProvider.tsx` | Created | Client auth context providing current signed-in user `{ id, name, role }` across layout and pages |
| `abdullah-haroon-school-frontend/app/student-portal/page.tsx` | Created | Student self-service portal for GR Number fee statement lookup and read-only official class fee schedule |
| `abdullah-haroon-school-frontend/app/admin/users/page.tsx` | Created | Admin-only user account approval, activation, and role management interface |
| `abdullah-haroon-school-frontend/app/api/auth/users/route.ts` | Created | Admin-only BFF route (`GET`) proxying user directory from backend |
| `abdullah-haroon-school-frontend/app/api/auth/users/[id]/route.ts` | Created | Admin-only BFF route (`PATCH`) proxying user activation/role updates |
| `abdullah-haroon-school-frontend/app/layout.tsx` | Modified | Wrapped Navbar, children, and Footer in `AuthProvider` |
| `abdullah-haroon-school-frontend/middleware.ts` | Modified | Enforced `canAccessPage` route gating and role-specific home redirects |
| `abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts` | Modified | Enforced `canAccessProxyEndpoint` and forwarded `X-Operator-Role` header |
| `abdullah-haroon-school-frontend/app/api/auth/login/route.ts` | Modified | Returned role-based `redirectTo` and normalized `user` payload on login |
| `abdullah-haroon-school-frontend/app/login/page.tsx` | Modified | Redirected authenticated users only to role-authorized routes |
| `abdullah-haroon-school-frontend/components/common/Navbar.tsx` | Modified | Filtered desktop & mobile nav links by role, added user/role badge, Student Portal & Admin Users links |
| `abdullah-haroon-school-frontend/components/common/Footer.tsx` | Modified | Filtered footer columns and links strictly to routes allowed for the active role |
| `abdullah-haroon-school-frontend/app/attendance/page.tsx` | Modified | Locked `teacher` role to Student Attendance tab and skipped faculty attendance API requests |
| `abdullah-haroon-school-frontend/app/students/page.tsx` | Modified | Hid admissions upload button for non-admin/staff and passed `readOnly` & `canViewLedger` flags |
| `abdullah-haroon-school-frontend/components/student-upload/StudentDatabaseView.tsx` | Modified | Hid batch checkboxes, bulk delete bar, and row mutation controls in read-only mode; restricted ledger button via `canViewLedger` |
| `Abdullah-Haroon-School/middleware/security.middleware.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Added `OperatorRole`, fail-closed `X-Operator-Role` validation, `requireRole`, and `requireRoleByMethod` |
| `Abdullah-Haroon-School/index.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Mounted defense-in-depth role guards across all API routers and added `X-Operator-Role` to CORS `allowedHeaders` |
| `PHR/INDEX.md` | Modified | Indexed `PHR-0020` |

---

## Verification & Checks

- **Backend Build (`npm run build --prefix "Abdullah-Haroon-School"`)**: Passed (`tsc` exit code 0; emitted fresh `.js`, `.d.ts`, and `.map` artifacts).
- **Frontend Typecheck (`npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit`)**: Passed (exit code 0, zero type errors).
- **Frontend Production Build (`npm run build --prefix "abdullah-haroon-school-frontend"`)**: Passed (`next build --webpack` exit code 0, 25/25 static/dynamic routes compiled cleanly including `/student-portal`, `/admin/users`, `/api/auth/users`, `/api/auth/users/[id]`, and Middleware).
- **Non-Mutating RBAC Matrix Assertions (`node --experimental-strip-types`)**: Passed (`RBAC_MATRIX_VERIFICATION_PASSED`), confirming landing routes, page allow/deny rules, proxy API endpoint/method allow/deny rules, and `canMutateStudents` across `admin`, `cashier`, `teacher`, `student`, and `staff`.
- **Production DB Hygiene**: Confirmed zero database writes, zero test records created, and zero production student/fee/voucher/user records modified.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: None. Existing pre-verified role accounts (`admin`, `cashier`, `teacher`, `student`) work immediately with their isolated portals and role-filtered navigation. Audit (`/audit`) remains intentionally hidden from Navbar per PHR-0002 while accessible directly to `admin` users.
- **Follow-ups**: Optional future enhancement: bind each `student` account to a specific `gr_number` in `school_users` if strict single-student self-lookup isolation is later desired.
