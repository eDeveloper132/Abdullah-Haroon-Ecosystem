---
id: PHR-0039
title: "Remediate PHR-0038 Lock email_verified as OTP-Only Separate Deactivated Accounts Document Bootstrap Exception and Add Approval Gate Tests"
stage: bugfix
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T17:36:30+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "Abdullah-Haroon-School/tests/auth-approval-gate.test.mjs"
  - "PHR/records/PHR-0039-remediate-phr-0038-lock-email-verified-as-otp-only-separate-.prompt.md"
files_modified:
  - "Abdullah-Haroon-School/models/user.model.ts"
  - "Abdullah-Haroon-School/models/user.model.js"
  - "Abdullah-Haroon-School/models/user.model.js.map"
  - "Abdullah-Haroon-School/models/user.model.d.ts"
  - "Abdullah-Haroon-School/models/user.model.d.ts.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.js"
  - "Abdullah-Haroon-School/controllers/auth.controller.js.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts.map"
  - "abdullah-haroon-school-frontend/app/admin/users/page.tsx"
  - "docs/ROLE_PAGE_DESIGN_BLUEPRINT.md"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "node Abdullah-Haroon-School/tests/auth-approval-gate.test.mjs"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Remediate PHR-0038 Lock email_verified as OTP-Only Separate Deactivated Accounts Document Bootstrap Exception and Add Approval Gate Tests\" --stage bugfix --scope ecosystem --actor \"Antigravity\" --tags \"auth,approval-gate,email-verification,security,tests\" --prompt \"read phr 0038 -> Pick answers for yourself after analyzing safest and creative\""
tags: ["auth", "approval-gate", "email-verification", "security", "tests"]
---

# PHR-0039: Remediate PHR-0038 Lock email_verified as OTP-Only Separate Deactivated Accounts Document Bootstrap Exception and Add Approval Gate Tests

## User Prompt

> read phr 0038 -> Pick answers for yourself after analyzing safest and creative

---

## Action Summary

Remediated all four findings and follow-up design questions from **PHR-0038** (`Audit PHR-0037 Mandatory Administrator Approval Gate`) using the safest, cleanest security-first choices:

1. **Locked `email_verified` as Strictly OTP-Only (Immutable to Admin PATCH)**: Removed `email_verified` from admin mutation capabilities in `PATCH /api/auth/users/:id` (`parseAdminAccessPatchBody` now rejects any payload containing `email_verified` with HTTP `400`), and enforced `assertTargetEligibleForApproval(target)` strictly against the persisted database `target.email_verified === true` state so an administrator can never bypass 6-digit email OTP verification or activate an unverified account in a single request.
2. **Separated Pending Initial Approval vs. Previously Deactivated Accounts**: Added `deactivated_at: Date | null` to the `User` schema/model, preserved original `approved_at` while clearing `deactivated_at: null` on reactivation, stamped `deactivated_at: new Date()` when deactivating an active account (including legacy accounts created before `approved_at` existed), and updated `/admin/users` with a dedicated `Deactivated (N)` filter tab, distinct rose `"Deactivated"` status badge, and `"Reactivate"` button separate from the amber `"Pending Approval"` queue and `"Approve Request"` action.
3. **Documented the Empty-DB Bootstrap Exception**: Updated `docs/ROLE_PAGE_DESIGN_BLUEPRINT.md` under Page 1 (`/login`) to explicitly codify both the immutable OTP-only `email_verified` invariant and the one-time empty-DB `AUTH_BOOTSTRAP_ADMIN` first-account initialization exception.
4. **Added Persistent Zero-DB Automated Regression Tests**: Created `Abdullah-Haroon-School/tests/auth-approval-gate.test.mjs` covering schema fail-closed defaults (`active=false`, `email_verified=false`, `approved_at=null`, `deactivated_at=null`), admin PATCH rejection of `email_verified` (`400`), valid/empty/invalid-role payloads, and approval eligibility guards without touching MongoDB.

---

## Detailed Actions Taken

1. **Backend Schema (`Abdullah-Haroon-School/models/user.model.ts`)**:
   - Added `deactivated_at: Date | null` to `IUser` and `UserSchema` (default `null`) so deactivating any active account — including legacy pre-`approved_at` accounts — reliably distinguishes previously active/deactivated accounts from brand-new signups awaiting initial approval.
2. **Backend Controller (`Abdullah-Haroon-School/controllers/auth.controller.ts`)**:
   - Added `deactivated_at` to `publicUser()`, `listUsersHandler` projection, and `updateUserAccessHandler` response.
   - Extracted and exported pure helper `parseAdminAccessPatchBody(body)`: explicitly rejects any request containing `email_verified` with HTTP `400` (`"email_verified cannot be modified by administrators; users must complete 6-digit email OTP verification."`), validates `active`, `role`, and `gr_number`, and rejects empty/invalid patches.
   - Extracted and exported pure helper `assertTargetEligibleForApproval(target)`: enforces `target.email_verified === true` strictly against existing database state before permitting `active: true` (HTTP `400` otherwise).
   - Updated `updateUserAccessHandler` to use both helpers, stamp `approved_at` (preserving prior `target.approved_at` when reactivating) / `approved_by_id` / `approved_by_name` and clear `deactivated_at = null` on activation, and stamp `deactivated_at = new Date()` when transitioning an active account to inactive.
3. **Frontend Admin User Management UI (`abdullah-haroon-school-frontend/app/admin/users/page.tsx`)**:
   - Extended `ManagedUser` with `deactivated_at?: string | null`.
   - Classified inactive users cleanly via `isPreviouslyDeactivated(u)` (`!u.active && (Boolean(u.approved_at) || Boolean(u.deactivated_at))`) and `isPendingInitialApproval(u)` (`u.email_verified && !u.active && !isPreviouslyDeactivated(u)`).
   - Added a dedicated `"deactivated"` filter tab (`Deactivated (N)`), distinct rose `"Deactivated"` badge, and `"Reactivate"` action button while keeping the amber Pending Approval Queue banner and `"Approve Request"` button exclusively for new verified accounts awaiting initial approval.
4. **Canonical Blueprint Documentation (`docs/ROLE_PAGE_DESIGN_BLUEPRINT.md`)**:
   - Documented under Page 1 (`/login`) that `email_verified` is strictly OTP-only and rejected on admin `PATCH /api/auth/users/:id`, and explicitly documented the one-time empty-DB `AUTH_BOOTSTRAP_ADMIN` bootstrap exception alongside standard self-signup approval gating.
5. **Persistent Zero-DB Automated Test Suite (`Abdullah-Haroon-School/tests/auth-approval-gate.test.mjs`)**:
   - Created a zero-DB Node ESM test suite importing the compiled `User` model and auth controller policy helpers to assert fail-closed schema defaults, HTTP `400` rejection of `email_verified: true`/`false` in admin patches, role/empty-body validation, and strict verified-only approval gating.
6. **Build & Verification**:
   - Compiled backend TypeScript (`npm run build --prefix "Abdullah-Haroon-School"`), emitting updated `.js`, `.js.map`, `.d.ts`, and `.d.ts.map` files for `models/user.model` and `controllers/auth.controller`.
   - Ran `node Abdullah-Haroon-School/tests/auth-approval-gate.test.mjs` (`ALL_AUTH_APPROVAL_GATE_TESTS_PASSED`).
   - Ran frontend strict TypeScript check (`npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit`) and production build (`npm run build --prefix "abdullah-haroon-school-frontend"` — `25/25` routes compiled cleanly).

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/models/user.model.ts` | Modified | Added `deactivated_at: Date \| null` (default `null`) to `IUser` and `UserSchema`. |
| `Abdullah-Haroon-School/models/user.model.js` | Modified | Compiled TypeScript output for `user.model.ts`. |
| `Abdullah-Haroon-School/models/user.model.js.map` | Modified | Source map for compiled `user.model.js`. |
| `Abdullah-Haroon-School/models/user.model.d.ts` | Modified | TypeScript declarations for `user.model.ts`. |
| `Abdullah-Haroon-School/models/user.model.d.ts.map` | Modified | Declaration map for `user.model.d.ts`. |
| `Abdullah-Haroon-School/controllers/auth.controller.ts` | Modified | Added `parseAdminAccessPatchBody` (rejects `email_verified` with `400`), `assertTargetEligibleForApproval`, and `deactivated_at` tracking/projection in `updateUserAccessHandler`, `listUsersHandler`, and `publicUser`. |
| `Abdullah-Haroon-School/controllers/auth.controller.js` | Modified | Compiled TypeScript output for `auth.controller.ts`. |
| `Abdullah-Haroon-School/controllers/auth.controller.js.map` | Modified | Source map for compiled `auth.controller.js`. |
| `Abdullah-Haroon-School/controllers/auth.controller.d.ts` | Modified | TypeScript declarations for `auth.controller.ts`. |
| `Abdullah-Haroon-School/controllers/auth.controller.d.ts.map` | Modified | Declaration map for `auth.controller.d.ts`. |
| `Abdullah-Haroon-School/tests/auth-approval-gate.test.mjs` | Created | Zero-DB automated test suite verifying fail-closed schema defaults, OTP-only `email_verified` immutability, and approval gate policy helpers. |
| `abdullah-haroon-school-frontend/app/admin/users/page.tsx` | Modified | Separated `Pending Approval` from `Deactivated` accounts (`deactivated_at` / `approved_at`), adding `Deactivated` filter tab, distinct rose badge, and `Reactivate` action button. |
| `docs/ROLE_PAGE_DESIGN_BLUEPRINT.md` | Modified | Documented OTP-only `email_verified` immutability and the one-time empty-DB `AUTH_BOOTSTRAP_ADMIN` initialization exception. |
| `PHR/records/PHR-0039-remediate-phr-0038-lock-email-verified-as-otp-only-separate-.prompt.md` | Created | Recorded PHR-0039 remediation details and verification outputs. |
| `PHR/INDEX.md` | Modified | Appended index row for `PHR-0039`. |

---

## Verification & Checks

- **Typecheck / Build**:
  - `npm run build --prefix "Abdullah-Haroon-School"` — exited `0` (clean `tsc` build, all `.js`/`.d.ts`/`.map` artifacts updated).
  - `npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit` — exited `0` (zero TypeScript errors).
  - `npm run build --prefix "abdullah-haroon-school-frontend"` — exited `0` (`next build --webpack`, compiled and prerendered `25/25` routes cleanly).
- **Commands / Probes**:
  - `node Abdullah-Haroon-School/tests/auth-approval-gate.test.mjs` — exited `0` (`ALL_AUTH_APPROVAL_GATE_TESTS_PASSED`).
  - `git status --short` — verified exact modified and created file paths across source, compiled backend artifacts, docs, tests, and PHR.
- **Production DB Hygiene**: Confirmed **zero** database connections, **zero** production MongoDB mutations, and **zero** sample/test records introduced. All automated tests ran purely in-memory against Mongoose schema defaults and exported controller policy functions.

---

## Outcome & Follow-ups

- **Outcome**: completed — all four PHR-0038 audit findings (OTP-only `email_verified` immutability, Pending Approval vs. Deactivated separation, documented bootstrap exception, and persistent zero-DB tests) are resolved and verified.
- **Risks / Notes**: Because `abdullah-haroon-school-frontend/.env.local` targets the deployed Vercel backend, deploying both updated backend (`Abdullah-Haroon-School`) and frontend (`abdullah-haroon-school-frontend`) builds will activate these updated admin PATCH validations and `deactivated_at` fields in production.
- **Follow-ups**: None required for local remediation; push/deploy when ready.
