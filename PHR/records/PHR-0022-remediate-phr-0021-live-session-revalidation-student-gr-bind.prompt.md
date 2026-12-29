---
id: PHR-0022
title: "Remediate PHR-0021 Live Session Revalidation Student GR Binding Fail-Closed Role Header and Last Admin Protection"
stage: bugfix
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T15:23:11+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "abdullah-haroon-school-frontend/utils/session-server.ts"
  - "PHR/records/PHR-0022-remediate-phr-0021-live-session-revalidation-student-gr-bind.prompt.md"
files_modified:
  - "Abdullah-Haroon-School/models/user.model.ts"
  - "Abdullah-Haroon-School/models/user.model.js"
  - "Abdullah-Haroon-School/models/user.model.js.map"
  - "Abdullah-Haroon-School/models/user.model.d.ts"
  - "Abdullah-Haroon-School/models/user.model.d.ts.map"
  - "Abdullah-Haroon-School/middleware/security.middleware.ts"
  - "Abdullah-Haroon-School/middleware/security.middleware.js"
  - "Abdullah-Haroon-School/middleware/security.middleware.js.map"
  - "Abdullah-Haroon-School/middleware/security.middleware.d.ts"
  - "Abdullah-Haroon-School/middleware/security.middleware.d.ts.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.js"
  - "Abdullah-Haroon-School/controllers/auth.controller.js.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts.map"
  - "Abdullah-Haroon-School/controllers/data.controller.ts"
  - "Abdullah-Haroon-School/controllers/data.controller.js"
  - "Abdullah-Haroon-School/controllers/data.controller.js.map"
  - "Abdullah-Haroon-School/controllers/data.controller.d.ts"
  - "Abdullah-Haroon-School/controllers/data.controller.d.ts.map"
  - "Abdullah-Haroon-School/routes/auth.route.ts"
  - "Abdullah-Haroon-School/routes/auth.route.js"
  - "Abdullah-Haroon-School/routes/auth.route.js.map"
  - "Abdullah-Haroon-School/routes/auth.route.d.ts.map"
  - "Abdullah-Haroon-School/index.ts"
  - "Abdullah-Haroon-School/index.js"
  - "Abdullah-Haroon-School/index.js.map"
  - "Abdullah-Haroon-School/index.d.ts.map"
  - "abdullah-haroon-school-frontend/utils/rbac.ts"
  - "abdullah-haroon-school-frontend/middleware.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/check/route.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/login/route.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/users/route.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/users/[id]/route.ts"
  - "abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts"
  - "abdullah-haroon-school-frontend/components/common/AuthProvider.tsx"
  - "abdullah-haroon-school-frontend/app/student-portal/page.tsx"
  - "abdullah-haroon-school-frontend/app/admin/users/page.tsx"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "node --experimental-strip-types -e \"...PHR-0021 security and GR-binding assertions...\""
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Remediate PHR-0021 Live Session Revalidation Student GR Binding Fail-Closed Role Header and Last Admin Protection\" --stage bugfix --scope ecosystem --actor \"Antigravity\" --tags \"rbac,security,session-revalidation,gr-binding,admin-protection,remediation\" --prompt \"Read PHR 0021 -> yes (implement all PHR-0021 audit remediations and user decisions)\""
tags: ["rbac", "security", "session-revalidation", "gr-binding", "admin-protection", "remediation"]
---

# PHR-0022: Remediate PHR-0021 Live Session Revalidation Student GR Binding Fail-Closed Role Header and Last Admin Protection

## User Prompt

> Read PHR 0021 -> yes (implement all PHR-0021 audit remediations and user decisions)

---

## Action Summary

Implemented every Critical, High, Medium, and PHR-accuracy remediation identified in `PHR-0021` according to all five recorded user decisions:

1. **Live MongoDB Session Revalidation**: Eliminated stale 7-day privilege retention by revalidating `active`, `email_verified`, `role`, and `gr_number` from MongoDB on every authenticated request across Next.js Edge middleware, `/api/auth/check`, `/api/proxy/[...path]`, `/api/auth/users`, `/api/auth/users/[id]`, and Express backend protected routes (`requireActiveOperator`). Deactivated/unverified/deleted accounts have their session cookie cleared immediately; role changes take effect immediately and sync the signed cookie.
2. **Strict Single-GR Student Account Isolation**: Added `gr_number` to `school_users`, enforced uniqueness and Student-role-only binding in Admin user management, enforced server-side matching against `gr_number` in frontend BFF proxy (`canAccessProxyEndpoint`), Express `/api/data` guard, and `getStudentLedgerHandler`, and locked `/student-portal` to the student's prefilled bound GR number (no arbitrary GR number lookup for `student` accounts).
3. **Fail-Closed Missing `X-Operator-Role`**: Removed the `"admin"` fallback in `requireApiAuth()` so missing `X-Operator-Role` sets `req.operator.role = null`, and `requireActiveOperator` / `requireRole` / `requireRoleByMethod` reject missing or unrecognized role headers with HTTP `403`.
4. **Final Active Verified Administrator Protection**: Added pre-update and race-safe post-update guards in `updateUserAccessHandler` (plus UI lock indicators in `/admin/users`) guaranteeing at least one active, email-verified `admin` account always remains.
5. **Legacy `staff` Role Preserved**: Retained `staff` as the general admissions/attendance role per user decision.

---

## Detailed Actions Taken

1. **Backend Schema, Auth Endpoints, and Defense-in-Depth Middleware**:
   - Updated `Abdullah-Haroon-School/models/user.model.ts` to add `gr_number: string | null` (trimmed, sparse-indexed, max 40 chars).
   - Updated `Abdullah-Haroon-School/middleware/security.middleware.ts`:
     - Removed the fail-open `"admin"` fallback when `X-Operator-Role` is omitted (`operatorRole` is `null` unless a valid role header is supplied; invalid headers fail closed with `403`).
     - Added `requireActiveOperator` middleware to reject missing `X-Operator-Role` (`403`), validate operator ObjectId (`401`), query MongoDB `school_users` for `active`, `email_verified`, `role`, and `gr_number`, reject inactive/unverified/deleted accounts, and overwrite `req.operator` with authoritative DB values.
   - Updated `Abdullah-Haroon-School/controllers/auth.controller.ts`:
     - Added `getSessionStatusHandler` (`GET /api/auth/session`) for live session validation from Next.js middleware and BFF routes.
     - Included `gr_number` in `publicUser()`, `loginHandler`, and `listUsersHandler`.
     - Enhanced `updateUserAccessHandler` to support `gr_number` binding (unique case-insensitive across accounts, restricted to `student` role, auto-cleared if role changes away from `student`) and protect the final active, email-verified administrator with both pre-check (`400`) and concurrent race rollback guard (`409`).
   - Updated `Abdullah-Haroon-School/routes/auth.route.ts` to expose `GET /session` and guard `GET /users` and `PATCH /users/:id` with `requireActiveOperator, requireRole("admin")`.
   - Updated `Abdullah-Haroon-School/index.ts` to mount `requireActiveOperator` across all 8 protected API routers and tighten `/api/data` student ledger access to match the user's bound `req.operator.gr_number`.
   - Updated `Abdullah-Haroon-School/controllers/data.controller.ts` (`getStudentLedgerHandler`) with defense-in-depth student GR-number verification so a `student` role cannot query another student by GR number or MongoDB `_id`.

2. **Frontend Server Revalidation, BFF Hardening, and Portal UI**:
   - Created `abdullah-haroon-school-frontend/utils/session-server.ts` with Edge/Node-safe `revalidateSessionWithBackend`, `clearSessionCookie`, and `syncSessionCookieIfChanged`.
   - Updated `abdullah-haroon-school-frontend/utils/rbac.ts` (`canAccessProxyEndpoint`) to require a matching `boundGrNumber` for `student` ledger requests (`GET data/students/:gr/ledger`).
   - Updated `abdullah-haroon-school-frontend/middleware.ts`, `app/api/auth/check/route.ts`, `app/api/proxy/[...path]/route.ts`, `app/api/auth/users/route.ts`, and `app/api/auth/users/[id]/route.ts` to revalidate every authenticated request against MongoDB, fail closed when invalid/unavailable, clear cookies on deactivation/unverification, and sync cookies when roles change.
   - Updated `abdullah-haroon-school-frontend/app/api/auth/login/route.ts` and `components/common/AuthProvider.tsx` to carry `gr_number` and `email` in auth state.
   - Updated `abdullah-haroon-school-frontend/app/student-portal/page.tsx` to lock `student` users to their prefilled bound GR number (or show a link-required notice if unassigned) while retaining admin preview lookup for `admin` users.
   - Updated `abdullah-haroon-school-frontend/app/admin/users/page.tsx` to add inline **Student GR #** binding controls and disable demoting/deactivating the final active verified administrator.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/models/user.model.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Added `gr_number` field to `school_users` schema |
| `Abdullah-Haroon-School/middleware/security.middleware.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Failed closed on missing `X-Operator-Role`; added live MongoDB `requireActiveOperator` middleware |
| `Abdullah-Haroon-School/controllers/auth.controller.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Added `GET /api/auth/session`, student `gr_number` binding & uniqueness, and race-safe final active admin protection |
| `Abdullah-Haroon-School/controllers/data.controller.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Enforced bound `gr_number` inside `getStudentLedgerHandler` for `student` role |
| `Abdullah-Haroon-School/routes/auth.route.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Added `/session` route and mounted `requireActiveOperator, requireRole("admin")` on `/users` routes |
| `Abdullah-Haroon-School/index.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Mounted `requireActiveOperator` across all protected API routers and enforced bound `gr_number` on `/api/data` |
| `abdullah-haroon-school-frontend/utils/session-server.ts` | Created | Shared Edge/Node MongoDB session revalidation, cookie clearing, and cookie role-sync utilities |
| `abdullah-haroon-school-frontend/utils/rbac.ts` | Modified | Enforced `boundGrNumber` matching in `canAccessProxyEndpoint` for `student` ledger access |
| `abdullah-haroon-school-frontend/middleware.ts` | Modified | Revalidated live DB `active`/`email_verified`/`role` on every authenticated page request |
| `abdullah-haroon-school-frontend/app/api/auth/check/route.ts` | Modified | Revalidated live DB session and returned `gr_number`; cleared cookie on invalid session |
| `abdullah-haroon-school-frontend/app/api/auth/login/route.ts` | Modified | Included `gr_number` and `email` in login response user payload |
| `abdullah-haroon-school-frontend/app/api/auth/users/route.ts` | Modified | Revalidated live DB admin role before proxying `GET /api/auth/users` |
| `abdullah-haroon-school-frontend/app/api/auth/users/[id]/route.ts` | Modified | Revalidated live DB admin role before proxying `PATCH /api/auth/users/:id` |
| `abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts` | Modified | Revalidated live DB state, enforced student `gr_number` binding, and forwarded authoritative operator headers |
| `abdullah-haroon-school-frontend/components/common/AuthProvider.tsx` | Modified | Added `gr_number` and `email` to `AuthUser` context |
| `abdullah-haroon-school-frontend/app/student-portal/page.tsx` | Modified | Locked Student Portal fee statement lookup strictly to the account's prefilled bound `gr_number` |
| `abdullah-haroon-school-frontend/app/admin/users/page.tsx` | Modified | Added Student GR # binding column and final active verified admin lock indicator |
| `PHR/records/PHR-0022-remediate-phr-0021-live-session-revalidation-student-gr-bind.prompt.md` | Created | Recorded PHR-0021 remediation details and complete file ledger |
| `PHR/INDEX.md` | Modified | Indexed `PHR-0022` |

---

## Verification & Checks

- **Backend Build (`npm run build --prefix "Abdullah-Haroon-School"`)**: Passed (`tsc` exit code 0; emitted all `.js`, `.d.ts`, and `.map` artifacts).
- **Frontend Typecheck (`npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit`)**: Passed (exit code 0, zero type errors).
- **Frontend Production Build (`npm run build --prefix "abdullah-haroon-school-frontend"`)**: Passed (`next build --webpack` exit code 0, 25/25 routes compiled cleanly).
- **Security & RBAC Assertions (`node --experimental-strip-types`)**: Passed (`PHR_0021_SECURITY_ASSERTIONS_PASSED`), verifying:
  - Student ledger proxy allows exact bound GR match and denies mismatched GR, null/empty GR, non-GET methods, and student list queries.
  - Backend `requireApiAuth` sets `req.operator.role = null` (never `"admin"`) when `X-Operator-Role` is omitted, rejects invalid role values with `403`, and both `requireActiveOperator` and `requireRole("admin")` reject missing/null roles with `403`.
- **Production DB Hygiene**: Confirmed zero database writes, zero sample/test records inserted, and zero production student/voucher/user records mutated.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: Existing `student` accounts (including the demo student account) start with `gr_number: null` until an administrator binds a GR Number from `/admin/users`, ensuring no student account can view another student's ledger by default.
- **Follow-ups**: Administrator can sign in and link the demo or real student account(s) to their respective GR Number(s) under **Users & Roles** (`/admin/users`).
