---
id: PHR-0038
title: "Audit PHR-0037 Mandatory Administrator Approval Gate"
stage: audit
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T17:29:51+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0038-audit-phr-0037-mandatory-administrator-approval-gate.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node --input-type=module -e 'import assert from \"node:assert/strict\"; import { User } from \"./Abdullah-Haroon-School/models/user.model.js\"; const user = new User({ name: \"Schema Check\", email: \"schema-check@example.test\", password_hash: \"not-a-real-password-hash\" }); assert.equal(user.active, false); assert.equal(user.email_verified, false); assert.equal(user.approved_at, null); assert.equal(user.approved_by_id, null); assert.equal(user.approved_by_name, null); console.log(\"USER_APPROVAL_SCHEMA_INVARIANTS_PASSED\");'"
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0037 Mandatory Administrator Approval Gate\" --stage audit --scope ecosystem --actor \"Copilot\" --tags \"audit,authentication,email-verification,admin-approval,authorization\" --prompt \"[PHR-0037-enforce-mandatory-admin-approval-gate-after-user-email-verif.prompt.md](file:///d%3A/Abdullah%20Haroon%20Systems/PHR/records/PHR-0037-enforce-mandatory-admin-approval-gate-after-user-email-verif.prompt.md)\""
tags: ["audit", "authentication", "email-verification", "admin-approval", "authorization"]
---

# PHR-0038: Audit PHR-0037 Mandatory Administrator Approval Gate

## User Prompt

> [PHR-0037-enforce-mandatory-admin-approval-gate-after-user-email-verif.prompt.md](file:///d%3A/Abdullah%20Haroon%20Systems/PHR/records/PHR-0037-enforce-mandatory-admin-approval-gate-after-user-email-verif.prompt.md)

---

## Action Summary

Audited PHR-0037 across user creation, OTP verification/resend, password login, session revalidation, Admin approval APIs, the frontend BFF, and the approval UI. Ordinary signups remain inactive until Admin activation, and login/session authorization correctly enforce both verification and active state. Two exceptions prevent the stated gate from being absolute: the Admin API can set `email_verified` itself while activating an account, and the bootstrap-first-user path is active Admin after OTP without a separate approval.

---

## Detailed Actions Taken

1. Compared PHR-0037's lifecycle claims and changed-file ledger with the backend and frontend flows.
2. Traced signup defaults and bootstrap exception, verify/resend responses, login checks, live session checks, Admin authorization and access update rules, and UI status filters.
3. Reproduced the User schema defaults in memory without connecting to MongoDB.
4. Ran backend build, frontend TypeScript check, and frontend production build.
5. Created this audit record and indexed it; no production database connection or write was used.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0037-enforce-mandatory-admin-approval-gate-after-user-email-verif.prompt.md` | Reviewed | Compared claimed approval lifecycle and verification evidence with source. |
| `Abdullah-Haroon-School/models/user.model.ts` | Reviewed | Checked fail-closed active/email defaults and approval metadata. |
| `Abdullah-Haroon-School/controllers/auth.controller.ts` | Reviewed | Traced signup/bootstrap, OTP verification/resend, login, and Admin access mutation paths. |
| `Abdullah-Haroon-School/middleware/security.middleware.ts` | Reviewed | Confirmed live operator gate rejects unverified and inactive accounts. |
| `Abdullah-Haroon-School/routes/auth.route.ts` | Reviewed | Checked Admin-only protection on account listing and access mutation. |
| `abdullah-haroon-school-frontend/app/api/auth/login/route.ts` | Reviewed | Confirmed BFF creates session cookie only after successful backend login. |
| `abdullah-haroon-school-frontend/app/api/auth/users/route.ts` | Reviewed | Checked live-session revalidation and Admin-only forwarding. |
| `abdullah-haroon-school-frontend/app/api/auth/users/[id]/route.ts` | Reviewed | Checked live-session revalidation and Admin-only mutation forwarding. |
| `abdullah-haroon-school-frontend/app/login/page.tsx` | Reviewed | Checked pending-approval messages and OTP transition behavior. |
| `abdullah-haroon-school-frontend/app/admin/users/page.tsx` | Reviewed | Checked approval controls, pending queue filters, and account status presentation. |
| `PHR/records/PHR-0038-audit-phr-0037-mandatory-administrator-approval-gate.prompt.md` | Created | Recorded audit findings and verification. |
| `PHR/INDEX.md` | Modified | Added PHR-0038. |

---

## Verification & Checks

- **Typecheck / Build**:
  - Backend `npm run build --prefix "Abdullah-Haroon-School"` passed.
  - Frontend `npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit` passed.
  - Frontend `npm run build --prefix "abdullah-haroon-school-frontend"` passed and generated 25/25 routes. Existing Next.js lockfile-root and deprecated middleware warnings remain.
- **Commands / Probes**: In-memory Mongoose schema check passed (`USER_APPROVAL_SCHEMA_INVARIANTS_PASSED`) for `active=false`, `email_verified=false`, and null approval metadata. Source inspection confirms backend login and live session middleware enforce verification and active state. No automated integration test for the full signup/verification/approval/login lifecycle was found in the inspected files.
- **Production DB Hygiene**: No DB connection or writes were used; no sample or test records were created.

---

## Outcome & Follow-ups

- **Outcome**: Audit completed; the normal post-signup path is gated, but the stated invariant has exceptions.
- **Risks / Notes**:
  - **Medium — Admin PATCH can bypass OTP verification:** `updateUserAccessHandler` accepts `email_verified` from the request and uses `finalUpdates.email_verified` as proof for the activation check. An authenticated Admin can submit `email_verified: true` and `active: true` together; the handler stamps approval metadata and makes the account login-eligible without a successful OTP verification. The UI does not expose this field, but the backend accepts it.
  - **Policy exception — Bootstrap first user bypasses separate Admin approval:** If `school_users` is empty and the bootstrap lock is claimed, signup explicitly sets `role: "admin"` and `active: true`. That account can sign in after OTP verification without an Admin approving it. This may be required to initialize the system, but it contradicts a literal "every signup requires Admin approval" claim and should be documented as an explicit exception.
  - **Low — Pending queue conflates deactivation with non-approval:** The UI defines pending approval as `email_verified && !active`. Previously approved accounts deactivated by an Admin therefore appear in the "Pending Approval" queue and banner as if awaiting first approval; there is no separate approval state.
  - **Positive:** Ordinary signups are created inactive with email unverified; login rejects unverified and inactive users; live session middleware rechecks both fields; Admin endpoints require an active verified Admin; the BFF only creates a session on successful backend login; server-side approval blocks accounts that remain unverified.
- **Follow-up Questions**:
  1. Should `email_verified` be immutable to the Admin access endpoint so only successful OTP verification can set it?
  2. Is bootstrap-first-user activation an approved exception to the mandatory Admin-approval policy, and should that exception be explicitly documented?
  3. Should the UI distinguish previously approved-but-deactivated accounts from verified accounts awaiting initial approval?
  4. Should a focused no-database integration test cover the API-level rule that Admin access updates cannot manufacture email verification?
