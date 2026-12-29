---
id: PHR-0024
title: "Remediate PHR-0023 DB Unique Partial GR Index Official Student Validation ACID Admin Lock Unified Session Guard and Live GR Verification"
stage: bugfix
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T15:47:46+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0024-remediate-phr-0023-db-unique-partial-gr-index-official-stude.prompt.md"
files_modified:
  - "Abdullah-Haroon-School/models/user.model.ts"
  - "Abdullah-Haroon-School/models/user.model.js"
  - "Abdullah-Haroon-School/models/user.model.js.map"
  - "Abdullah-Haroon-School/models/user.model.d.ts"
  - "Abdullah-Haroon-School/models/user.model.d.ts.map"
  - "Abdullah-Haroon-School/models/counter.model.ts"
  - "Abdullah-Haroon-School/models/counter.model.js"
  - "Abdullah-Haroon-School/models/counter.model.js.map"
  - "Abdullah-Haroon-School/models/counter.model.d.ts"
  - "Abdullah-Haroon-School/models/counter.model.d.ts.map"
  - "Abdullah-Haroon-School/middleware/security.middleware.ts"
  - "Abdullah-Haroon-School/middleware/security.middleware.js"
  - "Abdullah-Haroon-School/middleware/security.middleware.js.map"
  - "Abdullah-Haroon-School/middleware/security.middleware.d.ts"
  - "Abdullah-Haroon-School/middleware/security.middleware.d.ts.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.js"
  - "Abdullah-Haroon-School/controllers/auth.controller.js.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts.map"
  - "Abdullah-Haroon-School/routes/auth.route.ts"
  - "Abdullah-Haroon-School/routes/auth.route.js"
  - "Abdullah-Haroon-School/routes/auth.route.js.map"
  - "Abdullah-Haroon-School/routes/auth.route.d.ts.map"
  - "Abdullah-Haroon-School/scripts/provision-role-accounts.mjs"
  - "abdullah-haroon-school-frontend/app/admin/users/page.tsx"
  - "abdullah-haroon-school-frontend/next-env.d.ts"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "node -e \"...PHR-0023 schema index and guard assertions...\""
  - "node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Remediate PHR-0023 DB Unique Partial GR Index Official Student Validation ACID Admin Lock Unified Session Guard and Live GR Verification\" --stage bugfix --scope ecosystem --actor \"Antigravity\" --tags \"rbac,security,mongodb-index,acid-transaction,gr-binding,remediation\" --prompt \"Pick answers for yourself after analyzing safest and creative\""
tags: ["rbac", "security", "mongodb-index", "acid-transaction", "gr-binding", "remediation"]
---

# PHR-0024: Remediate PHR-0023 DB Unique Partial GR Index Official Student Validation ACID Admin Lock Unified Session Guard and Live GR Verification

## User Prompt

> Pick answers for yourself after analyzing safest and creative

---

## Action Summary

Analyzed and resolved every open architectural question and finding from `PHR-0023` using the safest, most resilient database-level invariants:

1. **Canonical Case-Insensitive DB Partial Unique Index on `gr_number_normalized`**: Preserves exact display formatting in `gr_number` while enforcing atomic database-level uniqueness via `gr_number_normalized` (`partialFilterExpression: { gr_number_normalized: { $type: "string", $gt: "" } }`), allowing unlimited `null` non-student/unbound accounts and returning HTTP `409` on duplicate key (`code === 11000`).
2. **Official Student Record Verification on Binding**: Requires that every bound `gr_number` exists in the official `students` collection, normalizes it to the student's canonical `gr_number`, returns confirmed student details (`boundStudent: { gr_number, student_name, class_name, status }`) to `/admin/users`, and keeps binding strictly manual/admin-controlled to prevent self-claim impersonation.
3. **Serialized ACID Transaction for Final Active Verified Administrator Protection**: Wraps admin access updates inside a MongoDB `mongoose.startSession()` transaction that acquires a serialized write-lock on `Counter` (`_id: "AUTH_ADMIN_ACCESS_GUARD"`) to prevent snapshot-isolation write-skew when two admins attempt concurrent demotions (with graceful standalone-server fallback).
4. **Unified Live Operator Middleware on `/api/auth/session`**: Refactored `requireActiveOperator` into `createActiveOperatorGuard({ requireRoleHeader })`, mounting `requireRoleHeader: false` on `GET /api/auth/session` (single source of truth for DB validation) while preserving `requireRoleHeader: true` (fail-closed `403` on missing `X-Operator-Role`) on all protected routes.
5. **Live Read-Only GR Binding Verification**: Upgraded `provision-role-accounts.mjs --verify-only` (strictly read-only with `autoIndex: !verifyOnly`) to report every account's `gr_number`, partial unique index status, duplicate bindings, nonexistent/orphaned GR bindings, and unbound student accounts, and executed it live against MongoDB Atlas.

---

## Detailed Actions Taken

1. **Database Schema & Serialized Lock (`models/user.model.ts`, `models/counter.model.ts`)**:
   - Added `gr_number_normalized: string | null`, `normalizeGrNumber()`, `pre("validate")` sync hook, and partial unique index `uniq_school_users_gr_number_normalized` on `UserSchema`.
   - Added `acquireAdminAccessGuardLock(session)` in `counter.model.ts` using `_id: "AUTH_ADMIN_ACCESS_GUARD"`.

2. **Unified Guard Middleware & Auth Routes (`middleware/security.middleware.ts`, `routes/auth.route.ts`)**:
   - Refactored `requireActiveOperator` to `createActiveOperatorGuard({ requireRoleHeader = true })`, selecting `email` alongside `name`, `role`, `active`, `email_verified`, `gr_number`.
   - Mounted `createActiveOperatorGuard({ requireRoleHeader: false })` on `GET /api/auth/session` in `routes/auth.route.ts`.

3. **Auth Controller Hardening (`controllers/auth.controller.ts`) & Admin UI (`app/admin/users/page.tsx`)**:
   - Simplified `getSessionStatusHandler` to return the middleware-validated `req.operator` state with zero duplicated DB queries.
   - Updated `updateUserAccessHandler` to verify bound GR numbers against `Student`, write canonical `gr_number` + `gr_number_normalized`, run admin/access updates inside a serialized MongoDB transaction (`txSession.withTransaction` + `acquireAdminAccessGuardLock`), abort cleanly on invariant violations (`AdminTxAbortError`), and map duplicate key `11000` to HTTP `409`.
   - Updated `abdullah-haroon-school-frontend/app/admin/users/page.tsx` to display confirmed linked student name and class when saving a GR binding.

4. **Read-Only Live Account & GR Verification (`scripts/provision-role-accounts.mjs`)**:
   - Added `gr_number`, `gr_number_normalized`, partial unique index definition (`autoIndex: !verifyOnly`), and read-only `students` lookup to `--verify-only`.
   - Verified live MongoDB Atlas state read-only: 4 accounts, all `gr_number=null`, 0 duplicates, 0 orphaned GRs, 1 unbound demo student awaiting manual admin binding in `/admin/users`.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/models/user.model.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Added `gr_number_normalized`, `normalizeGrNumber`, pre-validate sync, and partial unique index `uniq_school_users_gr_number_normalized` |
| `Abdullah-Haroon-School/models/counter.model.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Added `acquireAdminAccessGuardLock` for serialized ACID admin-invariant transactions |
| `Abdullah-Haroon-School/middleware/security.middleware.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Refactored into `createActiveOperatorGuard({ requireRoleHeader })` and preserved strict `requireActiveOperator` |
| `Abdullah-Haroon-School/controllers/auth.controller.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Unified `/session` response, verified GR against `Student`, added serialized ACID transaction for last-admin protection, handled `11000` as `409` |
| `Abdullah-Haroon-School/routes/auth.route.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Mounted `createActiveOperatorGuard({ requireRoleHeader: false })` on `GET /session` |
| `Abdullah-Haroon-School/scripts/provision-role-accounts.mjs` | Modified | Added `gr_number` & `gr_number_normalized` schema, read-only index/duplicate/orphan/unbound student reporting |
| `abdullah-haroon-school-frontend/app/admin/users/page.tsx` | Modified | Displayed confirmed linked student name and class in admin toast after GR binding |
| `abdullah-haroon-school-frontend/next-env.d.ts` | Modified | Auto-updated Next.js route types during `next build` |
| `PHR/records/PHR-0024-remediate-phr-0023-db-unique-partial-gr-index-official-stude.prompt.md` | Created | Recorded PHR-0023 remediation and exact file/verification ledger |
| `PHR/INDEX.md` | Modified | Indexed `PHR-0024` |

---

## Verification & Checks

- **Backend Build (`npm run build --prefix "Abdullah-Haroon-School"`)**: Passed (`tsc` exit code 0).
- **Frontend Typecheck (`npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit`)**: Passed (exit code 0).
- **Frontend Production Build (`npm run build --prefix "abdullah-haroon-school-frontend"`)**: Passed (`next build --webpack` exit code 0, 25/25 routes compiled cleanly).
- **Schema & Guard Unit Assertions**: Passed (`PHR_0023_HARDENING_ASSERTIONS_PASSED` — verified `normalizeGrNumber`, partial unique index definition on `User.schema`, strict `403` on missing role header in `requireActiveOperator`, and `401` on invalid ObjectId in `createActiveOperatorGuard({ requireRoleHeader: false })`).
- **Live Read-Only MongoDB Verification (`node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only`)**: Passed (exit code 0):
  - `AUTH_BOOTSTRAP_ADMIN lock present: true`
  - `Unique GR partial index present: false` *(will be built automatically by Mongoose when the updated backend boots on Vercel or locally; `--verify-only` intentionally uses `autoIndex: false` to guarantee zero DB writes)*
  - `Total school_users: 4` — all 4 accounts confirmed `active=true`, `email_verified=true`, `gr_number=null`
  - `Duplicate GR bindings: 0`, `Nonexistent/orphaned GR bindings: 0`, `Unbound student accounts: 1` (`student.demo@lnhschool.edu.pk` awaiting manual admin binding in `/admin/users`)
- **Production DB Hygiene**: Confirmed zero database writes, zero sample records inserted, and zero production student/fee/voucher/user records mutated.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: None. Remember to deploy/restart `Abdullah-Haroon-School` (or point local frontend `BACKEND_URL` to `http://localhost:3500` while running backend locally) so `GET /api/auth/session` and the `uniq_school_users_gr_number_normalized` index are active in the running backend environment.
- **Follow-ups**: Push/deploy backend (`Abdullah-Haroon-School`) and frontend (`abdullah-haroon-school-frontend`) when ready, then sign in as admin and optionally link `student.demo@lnhschool.edu.pk` to a student GR Number under `/admin/users`.
