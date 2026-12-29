---
id: PHR-0018
title: "Remediate PHR-0017 OTP Atomicity, Fail-Closed HMAC, Resend Cleanup, and Provisioning Evidence"
stage: bugfix
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T14:49:31+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "Abdullah-Haroon-School/scripts/provision-role-accounts.mjs"
  - "PHR/records/PHR-0018-remediate-phr-0017-otp-atomicity-fail-closed-hmac-resend-cle.prompt.md"
files_modified:
  - "PHR/INDEX.md"
  - "Abdullah-Haroon-School/.env.example"
  - "Abdullah-Haroon-School/controllers/auth.controller.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.js"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.js.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts.map"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only"
  - "node -e \"...\" (5/5 fail-closed HMAC and OTP helper verification checks)"
  - "node PHR/scripts/create-phr.mjs --title \"Remediate PHR-0017 OTP Atomicity, Fail-Closed HMAC, Resend Cleanup, and Provisioning Evidence\" --stage bugfix --scope ecosystem --actor \"Antigravity\" --tags \"security,auth,otp,atomicity,audit-remediation,ecosystem\" --prompt \"Read PHR 0017 / yes\""
tags: ["security", "auth", "otp", "atomicity", "audit-remediation", "ecosystem"]
---

# PHR-0018: Remediate PHR-0017 OTP Atomicity, Fail-Closed HMAC, Resend Cleanup, and Provisioning Evidence

## User Prompt

> Read PHR 0017 / yes

---

## Action Summary

Remediated all security-hardening and auditability findings from `PHR-0017`: removed the hardcoded HMAC fallback key so OTP signing fails closed when unconfigured, replaced OTP attempt counting, verification, invalidation, and resend cooldown checks with atomic MongoDB `findOneAndUpdate` operations to eliminate race conditions and survive serverless cold starts, cleared undelivered OTP fields on signup/resend email delivery failures, and added a retained secret-free `scripts/provision-role-accounts.mjs` utility with `--verify-only` read-only reporting.

---

## Detailed Actions Taken

1. **Fail-Closed OTP HMAC Secret (`controllers/auth.controller.ts`, `.env.example`)**:
   - Added `getOtpHmacSecret()` requiring `process.env.OTP_HMAC_SECRET || process.env.BACKEND_API_SECRET` and throwing when neither is set (zero hardcoded fallback).
   - Updated `signupHandler`, `verifyEmailOtpHandler`, and `resendVerificationHandler` to validate secret presence before mutating state and return HTTP `503` if unconfigured.
   - Documented optional `OTP_HMAC_SECRET=` in `Abdullah-Haroon-School/.env.example`.
2. **Atomic OTP Verification & Attempt-Cap Enforcement (`controllers/auth.controller.ts`)**:
   - Replaced read-then-save attempt counting in `verifyEmailOtpHandler` with an atomic `User.findOneAndUpdate` reserving an attempt slot (`email_otp_attempts: { $lt: OTP_MAX_ATTEMPTS }`, `email_otp_expires_at: { $gt: now }`, `$inc: { email_otp_attempts: 1 }`), preventing concurrent requests from racing past the 3-attempt cap.
   - Performed atomic verify-and-clear conditioned on the exact matching `email_otp_hash` and unexpired `email_otp_expires_at`.
   - On exhausted attempts or expiration, invalidated OTP fields conditioned on `email_otp_hash` so concurrent resends are never wiped.
3. **Atomic Resend Cooldown & Delivery-Failure OTP Cleanup (`controllers/auth.controller.ts`)**:
   - Replaced read-then-save resend cooldown checks in `resendVerificationHandler` with an atomic cooldown-guarded `User.findOneAndUpdate` (persisted in MongoDB, surviving Vercel serverless cold starts).
   - In both `signupHandler` and `resendVerificationHandler`, cleared ALL generated OTP fields (`email_otp_hash`, `email_otp_salt`, `email_otp_expires_at`, `email_otp_attempts`, and `email_otp_last_sent_at`) whenever email delivery fails, ensuring undelivered OTPs can never be redeemed.
4. **Retained Secret-Free Provisioning & Verification Script (`Abdullah-Haroon-School/scripts/provision-role-accounts.mjs`)**:
   - Added a reusable script supporting `--verify-only` (default, read-only) and `--apply` (driven strictly by environment variables; zero hardcoded passwords).
   - Executed `--verify-only` against MongoDB to confirm `AUTH_BOOTSTRAP_ADMIN` lock is present and all 4 accounts (`bsse2580127@szabist.pk` [`admin`], `student.demo@lnhschool.edu.pk` [`student`], `teacher.demo@lnhschool.edu.pk` [`teacher`], `cashier.demo@lnhschool.edu.pk` [`cashier`]) are `active=true` and `email_verified=true`.
5. **Verified Builds & Unit Checks**: Recompiled backend TypeScript (`0` errors), verified frontend TypeScript (`0` errors), and executed fail-closed HMAC + OTP verification unit checks (`5/5` passed).

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/controllers/auth.controller.ts` (+ `.js`/`.d.ts`/`.map`) | Modified | Added fail-closed `getOtpHmacSecret()`, atomic OTP attempt reservation and verify-and-clear, atomic resend cooldown, and full OTP field cleanup on delivery failure. |
| `Abdullah-Haroon-School/.env.example` | Modified | Documented optional dedicated `OTP_HMAC_SECRET`. |
| `Abdullah-Haroon-School/scripts/provision-role-accounts.mjs` | Created | Retained secret-free `--verify-only` / `--apply` account verification and provisioning script. |
| `PHR/records/PHR-0018-remediate-phr-0017-otp-atomicity-fail-closed-hmac-resend-cle.prompt.md` | Created | Recorded PHR-0017 remediation and live read-only verification results. |
| `PHR/INDEX.md` | Modified | Appended PHR-0018 entry to the master PHR index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - `npm run build --prefix "Abdullah-Haroon-School"` (`tsc`) — passed with exit code `0` (0 errors).
  - `npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit` — passed with exit code `0` (0 errors).
- **Commands / Probes**:
  - Fail-closed HMAC & OTP helper checks against compiled `controllers/auth.controller.js`: **ALL PASS (5/5, fail-closed verified)** — confirmed `getOtpHmacSecret()` throws when secrets are unset and `verifyOtpHash()` enforces exact email + OTP match.
  - Read-only `node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only` output:
    - `AUTH_BOOTSTRAP_ADMIN lock present: true`
    - `Total school_users: 4`
    - `bsse2580127@szabist.pk | role=admin | active=true | email_verified=true`
    - `cashier.demo@lnhschool.edu.pk | role=cashier | active=true | email_verified=true`
    - `student.demo@lnhschool.edu.pk | role=student | active=true | email_verified=true`
    - `teacher.demo@lnhschool.edu.pk | role=teacher | active=true | email_verified=true`
- **Production DB Hygiene**: Confirmed zero database writes or mutations occurred during this remediation and verification (`--verify-only` was strictly read-only).

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: All High and Medium findings from `PHR-0017` are resolved. Both OTP attempt capping and resend cooldowns are atomically enforced in MongoDB so they persist across Vercel serverless cold starts.
- **Follow-ups**: Deploy the updated backend and frontend commits to Vercel with your verified Gmail SMTP and auth env variables.
