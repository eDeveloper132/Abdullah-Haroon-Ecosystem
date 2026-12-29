---
id: PHR-0037
title: "Enforce Mandatory Admin Approval Gate After User Email Verification and Add Pending Approval Queue UI"
stage: implementation
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T17:25:40+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0037-enforce-mandatory-admin-approval-gate-after-user-email-verif.prompt.md"
files_modified:
  - "Abdullah-Haroon-School/models/user.model.ts"
  - "Abdullah-Haroon-School/models/user.model.js"
  - "Abdullah-Haroon-School/models/user.model.js.map"
  - "Abdullah-Haroon-School/models/user.model.d.ts"
  - "Abdullah-Haroon-School/models/user.model.d.ts.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.js"
  - "Abdullah-Haroon-School/controllers/auth.controller.js.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts.map"
  - "abdullah-haroon-school-frontend/app/login/page.tsx"
  - "abdullah-haroon-school-frontend/app/admin/users/page.tsx"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "node -e \"...USER_APPROVAL_SCHEMA_INVARIANTS_PASSED...\""
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Enforce Mandatory Admin Approval Gate After User Email Verification and Add Pending Approval Queue UI\" --stage implementation --scope ecosystem --actor \"Antigravity\" --tags \"auth,approval-gate,email-verification,admin-users,security\" --prompt \"When User signup and creates account, verifies his/her account but still will not be eligible until unless admin approved his/her request.\""
tags: ["auth", "approval-gate", "email-verification", "admin-users", "security"]
---

# PHR-0037: Enforce Mandatory Admin Approval Gate After User Email Verification and Add Pending Approval Queue UI

## User Prompt

> When User signup and creates account, verifies his/her account but still will not be eligible until unless admin approved his/her request.

---

## Action Summary

Hardened the end-to-end **Signup → Email Verification (6-digit 1-minute OTP) → Mandatory Administrator Approval** lifecycle across both backend and frontend so a newly registered user who verifies their email remains strictly ineligible to sign in until an Administrator approves their request:

1. **Fail-Closed Schema Default & Approval Metadata (`models/user.model.ts`)**:
   - Changed `UserSchema.active` default from `true` to `false` (fail closed at the database schema level).
   - Added `approved_at`, `approved_by_id`, and `approved_by_name` fields to record approval provenance.
2. **Strict Gate Ordering & Accurate Pending Messages (`controllers/auth.controller.ts`)**:
   - `verifyEmailOtpHandler` and `resendVerificationHandler` now accurately report `pendingApproval: true` and inform already-verified-but-unapproved users that administrator approval is still required (never stating `"You can sign in"` while `active === false`).
   - `loginHandler` continues blocking verified-but-unapproved accounts with HTTP `403` (`code: "ACCOUNT_PENDING_APPROVAL"`).
   - `updateUserAccessHandler` blocks activating/approving an account whose `email_verified !== true` (`HTTP 400`), stamps `approved_at` / `approved_by_id` / `approved_by_name` on approval, and records a dedicated `USER_ACCESS_APPROVED` security audit event.
3. **Clear 3-Step Approval Status on `/login` & Pending Queue on `/admin/users`**:
   - Updated `app/login/page.tsx` with a dedicated **Awaiting Administrator Approval** card (`✓ 1. Created` → `✓ 2. Verified` → `⏳ 3. Approval`) displayed after OTP verification for pending users and whenever a verified pending user attempts to sign in.
   - Updated `app/admin/users/page.tsx` with a **Pending Approval Queue** alert banner, status filter tabs (`All Accounts`, `Pending Approval`, `Approved & Active`, `Unverified Email`), explicit `Pending Admin Approval` / `Awaiting Email Verification` status badges, and disabled approval button until email verification is complete.

---

## Detailed Actions Taken

1. Updated `Abdullah-Haroon-School/models/user.model.ts` (`active.default = false`, added `approved_at`, `approved_by_id`, `approved_by_name`).
2. Updated `Abdullah-Haroon-School/controllers/auth.controller.ts` (`publicUser`, `verifyEmailOtpHandler`, `resendVerificationHandler`, `listUsersHandler`, `updateUserAccessHandler`).
3. Updated `abdullah-haroon-school-frontend/app/login/page.tsx` with the 3-step `pendingApprovalBanner` card and updated signup helper text.
4. Updated `abdullah-haroon-school-frontend/app/admin/users/page.tsx` with the Pending Approval Queue banner, filter tabs, status labels, and email-verified prerequisite guard on the Approve button.
5. Rebuilt backend and frontend, verified fail-closed schema defaults, and recorded `PHR-0037`.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/models/user.model.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Changed `active` default to `false`; added `approved_at`, `approved_by_id`, `approved_by_name` |
| `Abdullah-Haroon-School/controllers/auth.controller.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Fixed verified-but-unapproved messages on verify/resend, blocked approving unverified accounts (`400`), recorded approval metadata and `USER_ACCESS_APPROVED` audit log |
| `abdullah-haroon-school-frontend/app/login/page.tsx` | Modified | Added 3-step Awaiting Administrator Approval card and clear signup notice |
| `abdullah-haroon-school-frontend/app/admin/users/page.tsx` | Modified | Added Pending Approval Queue banner, filter tabs, explicit approval statuses, and unverified-email approval lock |
| `PHR/records/PHR-0037-enforce-mandatory-admin-approval-gate-after-user-email-verif.prompt.md` | Created | Recorded mandatory post-verification admin approval gate and UI updates |
| `PHR/INDEX.md` | Modified | Indexed `PHR-0037` |

---

## Verification & Checks

- **Backend Build (`npm run build --prefix "Abdullah-Haroon-School"`)**: Passed (`tsc` exit code 0).
- **Frontend Typecheck (`npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit`)**: Passed (exit code 0).
- **Frontend Production Build (`npm run build --prefix "abdullah-haroon-school-frontend"`)**: Passed (`next build --webpack` exit code 0, 25/25 routes compiled cleanly).
- **Schema Default Assertions**: Passed (`USER_APPROVAL_SCHEMA_INVARIANTS_PASSED` — confirmed new `User` instances default to `active: false`, `email_verified: false`, and null approval metadata).
- **Production DB Hygiene**: Confirmed zero database connections, zero mutations, and zero sample/test records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: None. Existing pre-verified active accounts (`admin`, `cashier`, `teacher`, `student`) are unaffected because they already have `active: true` and `email_verified: true`. Every new signup strictly follows `Signup (active=false, email_verified=false) -> 6-Digit 1-Min Email OTP (email_verified=true, active=false) -> Admin Approval in /admin/users (active=true) -> Eligible to Sign In`.
- **Follow-ups**: None.
