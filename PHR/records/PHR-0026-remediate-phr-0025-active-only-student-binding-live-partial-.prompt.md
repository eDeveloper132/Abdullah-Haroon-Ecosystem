---
id: PHR-0026
title: "Remediate PHR-0025 Active-Only Student Binding Live Partial Unique Index Startup Sync and Fail-Closed Transaction Guard"
stage: bugfix
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T16:03:40+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0026-remediate-phr-0025-active-only-student-binding-live-partial-.prompt.md"
files_modified:
  - "Abdullah-Haroon-School/models/user.model.ts"
  - "Abdullah-Haroon-School/models/user.model.js"
  - "Abdullah-Haroon-School/models/user.model.js.map"
  - "Abdullah-Haroon-School/models/user.model.d.ts"
  - "Abdullah-Haroon-School/models/user.model.d.ts.map"
  - "Abdullah-Haroon-School/middleware/security.middleware.ts"
  - "Abdullah-Haroon-School/middleware/security.middleware.js"
  - "Abdullah-Haroon-School/middleware/security.middleware.js.map"
  - "Abdullah-Haroon-School/middleware/security.middleware.d.ts.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.js"
  - "Abdullah-Haroon-School/controllers/auth.controller.js.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts.map"
  - "Abdullah-Haroon-School/scripts/provision-role-accounts.mjs"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --ensure-indexes"
  - "node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Remediate PHR-0025 Active-Only Student Binding Live Partial Unique Index Startup Sync and Fail-Closed Transaction Guard\" --stage bugfix --scope ecosystem --actor \"Antigravity\" --tags \"rbac,security,mongodb-index,acid-transaction,gr-binding,remediation\" --prompt \"read phr 0025 -> Pick answers for yourself after analyzing safest and creative\""
tags: ["rbac", "security", "mongodb-index", "acid-transaction", "gr-binding", "remediation"]
---

# PHR-0026: Remediate PHR-0025 Active-Only Student Binding Live Partial Unique Index Startup Sync and Fail-Closed Transaction Guard

## User Prompt

> read phr 0025 -> Pick answers for yourself after analyzing safest and creative

---

## Action Summary

Closed every High and Medium finding and open decision from `PHR-0025`:

1. **Created Live Partial Unique Index on MongoDB Atlas + Startup Fail-Fast Sync**: Added memoized `ensureUserAuthIndexes()` (`User.createIndexes()`) wired into `ensureDbConnection` (fails fast if a duplicate conflict blocks index creation), added an explicit `--ensure-indexes` schema-only migration mode to `provision-role-accounts.mjs`, executed it live on Atlas (zero document mutations), and verified `Unique GR partial index present: true` via read-only `--verify-only`.
2. **Removed Unserialized Standalone Fallback (Fail-Closed `503`)**: Updated `updateUserAccessHandler` so non-replica-set MongoDB instances without ACID transaction support fail closed with HTTP `503` instead of downgrading final-administrator protection to an unserialized fallback.
3. **Restricted Student Binding to `status: "Active"` Records**: Updated `updateUserAccessHandler` to reject binding a `Left`/archived student (`HTTP 400`), and added `Left-student GR bindings` reporting to `provision-role-accounts.mjs --verify-only`.
4. **Confirmed Safe Unbound Default for Demo Student**: Kept `student.demo@lnhschool.edu.pk` unbound (`gr_number=null`) so no demo account ever accesses real production student financial records without explicit administrator assignment.

---

## Detailed Actions Taken

1. **Startup Fail-Fast Auth Index Guarantee (`models/user.model.ts`, `middleware/security.middleware.ts`)**:
   - Exported `ensureUserAuthIndexes()` from `models/user.model.ts` (memoized per process, resetting on error so index conflicts fail fast instead of being silently ignored).
   - Called `await ensureUserAuthIndexes()` inside `ensureDbConnection` right after `await connectDB()`.
2. **Active-Only Student Binding & Fail-Closed ACID Transaction (`controllers/auth.controller.ts`)**:
   - Enforced `String(matchedStudent.status || "").trim().toLowerCase() === "active"` when binding `gr_number` (returning HTTP `400` for `Left` students).
   - Removed the unserialized non-transaction fallback in `updateUserAccessHandler`; unsupported standalone MongoDB deployments now fail closed with HTTP `503`.
3. **Explicit Schema Index Migration & Live Atlas Verification (`scripts/provision-role-accounts.mjs`)**:
   - Added `--ensure-indexes` mode (builds `uniq_school_users_gr_number_normalized` via `User.createIndexes()` with zero document writes).
   - Added `leftGrBindings` reporting to `--verify-only` (strictly read-only, `autoIndex: false`).
   - Executed `--ensure-indexes` and `--verify-only` live against MongoDB Atlas, confirming `Unique GR partial index present: true` with zero document mutations.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/models/user.model.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Exported memoized fail-fast `ensureUserAuthIndexes()` helper |
| `Abdullah-Haroon-School/middleware/security.middleware.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Wired `ensureUserAuthIndexes()` into `ensureDbConnection` on startup/cold start |
| `Abdullah-Haroon-School/controllers/auth.controller.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Enforced `Active`-only student GR binding (`400` on `Left`) and fail-closed `503` on non-replica-set standalone MongoDB |
| `Abdullah-Haroon-School/scripts/provision-role-accounts.mjs` | Modified | Added `--ensure-indexes` schema-only migration mode and `leftGrBindings` verification in `--verify-only` |
| `PHR/records/PHR-0026-remediate-phr-0025-active-only-student-binding-live-partial-.prompt.md` | Created | Recorded PHR-0025 remediation details, live index confirmation, and exact file ledger |
| `PHR/INDEX.md` | Modified | Indexed `PHR-0026` |

---

## Verification & Checks

- **Backend Build (`npm run build --prefix "Abdullah-Haroon-School"`)**: Passed (`tsc` exit code 0).
- **Frontend Typecheck (`npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit`)**: Passed (exit code 0).
- **Frontend Production Build (`npm run build --prefix "abdullah-haroon-school-frontend"`)**: Passed (`next build --webpack` exit code 0, 25/25 routes compiled cleanly).
- **Live Index Migration (`node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --ensure-indexes`)**: Passed (exit code 0; created `uniq_school_users_gr_number_normalized` with zero document writes).
- **Live Read-Only Verification (`node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only`)**: Passed (exit code 0):
  - `AUTH_BOOTSTRAP_ADMIN lock present: true`
  - `Unique GR partial index present: true`
  - `Total school_users: 4` (all `active=true`, `email_verified=true`, `gr_number=null`)
  - `Duplicate GR bindings: 0`, `Nonexistent/orphaned GR bindings: 0`, `Left-student GR bindings: 0`, `Unbound student accounts: 1` (`student.demo@lnhschool.edu.pk` — safe default)
- **Production DB Hygiene**: Confirmed zero document mutations, zero sample/test records inserted, and only the schema index `uniq_school_users_gr_number_normalized` created on `school_users`.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: The live MongoDB Atlas `school_users` collection now enforces `uniq_school_users_gr_number_normalized`. Deployment of the updated `Abdullah-Haroon-School` backend to Vercel (or running it locally on port `3500` with `BACKEND_URL=http://localhost:3500`) is still required so the running HTTP server serves `GET /api/auth/session` and all PHR-0022–0026 backend guards.
- **Follow-ups**: Push/deploy updated backend and frontend when ready.
