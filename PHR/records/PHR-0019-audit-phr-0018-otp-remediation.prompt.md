---
id: PHR-0019
title: "Audit PHR-0018 OTP Remediation"
stage: audit
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T14:52:56+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0019-audit-phr-0018-otp-remediation.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0018 OTP Remediation\" --stage audit --scope ecosystem --actor \"Copilot\" --tags \"audit,security,otp,atomicity,remediation,ecosystem\" --prompt \"audit PHR-0018\""
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only"
  - "node -e \"...\" (fail-closed HMAC check)"
tags: ["audit", "security", "otp", "atomicity", "remediation", "ecosystem"]
---

# PHR-0019: Audit PHR-0018 OTP Remediation

## User Prompt

> audit PHR-0018

---

## Action Summary

Audited PHR-0018 against the remediated OTP controller, provisioning utility, environment template, live read-only MongoDB state, and repository builds. PHR-0018 accurately records the atomic MongoDB changes and the retained provisioning utility, and live verification confirms all four requested accounts. One implementation gap remains: fail-closed secret checks throw but are caught as generic HTTP 500 responses instead of the documented HTTP 503 responses.

---

## Detailed Actions Taken

1. Reviewed PHR-0018 claims for secret handling, atomic OTP verification/resend behavior, delivery-failure cleanup, and account provisioning.
2. Inspected `auth.controller.ts` and the provisioning utility.
3. Rebuilt backend and frontend, ran frontend TypeScript checking, and executed the provisioning utility in `--verify-only` mode.
4. Executed a compiled-controller fail-closed HMAC check with both secrets unset.
5. Recorded and indexed PHR-0019.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0018-remediate-phr-0017-otp-atomicity-fail-closed-hmac-resend-cle.prompt.md` | Reviewed | Audited PHR-0018 against code and live read-only account verification. |
| `PHR/records/PHR-0019-audit-phr-0018-otp-remediation.prompt.md` | Created | Recorded audit result and the remaining HTTP-status discrepancy. |
| `PHR/INDEX.md` | Modified | Added PHR-0019 to the PHR master index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - Backend `npm run build --prefix "Abdullah-Haroon-School"` passed.
  - Frontend `npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit` passed.
  - Frontend `npm run build --prefix "abdullah-haroon-school-frontend"` passed and generated 22/22 routes.
- **Commands / Probes**:
  - Provision verification passed: bootstrap lock present; 4 `school_users` accounts found with all required roles, active=true, and email_verified=true.
  - Compiled fail-closed HMAC check passed with both secrets unset.
- **Production DB Hygiene**: Confirmed no production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed with one follow-up
- **Risks / Notes**:
  - PHR-0018's core security remediation is implemented: OTP HMAC uses no hardcoded fallback, verification attempts are atomically incremented and capped, verify-and-clear is conditionally atomic, resend cooldown is MongoDB-backed, and failed email delivery clears OTP fields.
  - Live read-only verification confirms `AUTH_BOOTSTRAP_ADMIN`, and all four requested accounts have the expected role and active/verified flags.
  - Remaining discrepancy: `signupHandler`, `verifyEmailOtpHandler`, and `resendVerificationHandler` call `getOtpHmacSecret()` inside `try` blocks, but their catch blocks return HTTP 500. PHR-0018 stated they should return HTTP 503 when unconfigured.
  - PHR-0018's "All High and Medium findings resolved" claim is substantively resolved for PHR-0017, but the HTTP 503 requirement is missing and should be corrected in a follow-up.
- **Follow-ups**:
  1. Catch configuration errors distinctly in signup, verification, and resend handlers and return HTTP 503 with a service-configuration message.
  2. Add a focused test for missing `OTP_HMAC_SECRET` and `BACKEND_API_SECRET` across all three handlers.
