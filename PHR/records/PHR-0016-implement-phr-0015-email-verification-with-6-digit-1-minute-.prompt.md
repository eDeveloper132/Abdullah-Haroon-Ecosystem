---
id: PHR-0016
title: "Implement PHR-0015 Email Verification with 6-Digit 1-Minute OTP and Provision Pre-Verified Role Accounts"
stage: implementation
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T14:10:55+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "Abdullah-Haroon-School/services/email.service.ts"
  - "Abdullah-Haroon-School/services/email.service.js"
  - "Abdullah-Haroon-School/services/email.service.d.ts"
  - "Abdullah-Haroon-School/services/email.service.js.map"
  - "Abdullah-Haroon-School/services/email.service.d.ts.map"
  - "abdullah-haroon-school-frontend/app/api/auth/verify-email/route.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/resend-verification/route.ts"
  - "PHR/records/PHR-0016-implement-phr-0015-email-verification-with-6-digit-1-minute-.prompt.md"
files_modified:
  - "PHR/INDEX.md"
  - "Abdullah-Haroon-School/package.json"
  - "Abdullah-Haroon-School/package-lock.json"
  - "Abdullah-Haroon-School/.env.example"
  - "Abdullah-Haroon-School/models/user.model.ts"
  - "Abdullah-Haroon-School/models/user.model.js"
  - "Abdullah-Haroon-School/models/user.model.d.ts"
  - "Abdullah-Haroon-School/models/user.model.js.map"
  - "Abdullah-Haroon-School/models/user.model.d.ts.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.js"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.js.map"
  - "Abdullah-Haroon-School/controllers/auth.controller.d.ts.map"
  - "Abdullah-Haroon-School/routes/auth.route.ts"
  - "Abdullah-Haroon-School/routes/auth.route.js"
  - "Abdullah-Haroon-School/routes/auth.route.d.ts"
  - "Abdullah-Haroon-School/routes/auth.route.js.map"
  - "Abdullah-Haroon-School/routes/auth.route.d.ts.map"
  - "abdullah-haroon-school-frontend/utils/auth.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/login/route.ts"
  - "abdullah-haroon-school-frontend/app/login/page.tsx"
files_deleted: []
commands_run:
  - "npm install --prefix \"Abdullah-Haroon-School\" nodemailer @types/nodemailer"
  - "node <scratch>/provision_users.mjs"
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "node -e \"import('./Abdullah-Haroon-School/controllers/auth.controller.js')...\" (8/8 OTP cryptographic & TTL checks)"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node PHR/scripts/create-phr.mjs --title \"Implement PHR-0015 Email Verification with 6-Digit 1-Minute OTP and Provision Pre-Verified Role Accounts\" --stage implementation --scope ecosystem --actor \"Antigravity\" --tags \"auth,email-verification,otp,roles,security,ecosystem\" --prompt \"...\""
tags: ["auth", "email-verification", "otp", "roles", "security", "ecosystem"]
---

# PHR-0016: Implement PHR-0015 Email Verification with 6-Digit 1-Minute OTP and Provision Pre-Verified Role Accounts

## User Prompt

> review PHR 0015 and implement the suitable plan, create demo pre-verified accounts, the existing account bsse2580127@szabist.pk make him admin, and other demo accounts should be one of the student, one teacher, and one cashier.

---

## Action Summary

Reviewed `PHR-0015` and implemented every resolved requirement for the email verification system across `Abdullah-Haroon-School` and `abdullah-haroon-school-frontend`: expanded `school_users` roles (`admin`, `staff`, `teacher`, `cashier`, `student`), added server-authoritative 6-digit 1-minute expiring OTP verification with per-OTP random salt + HMAC-SHA256 hashing and 3-attempt invalidation, enforced two independent login gates (`email_verified` and `active`), added dual Resend/SMTP email delivery with safe failure handling, added a conditional `"Verify Your Account"` button on `/login` (hidden from verified users) that sends a new verification link + 6-digit OTP, and provisioned the requested pre-verified accounts in `school_users` (promoting `bsse2580127@szabist.pk` to `admin` and creating pre-verified Student, Teacher, and Cashier demo login accounts).

---

## Detailed Actions Taken

1. **Resolved all PHR-0015 design prerequisites**:
   - **OTP vs. Link semantics**: 6-digit OTP is the single cryptographic proof (strict 60-second server expiry, 3-attempt cap, per-OTP 16-byte random salt + HMAC-SHA256); the emailed link (`/login?verify=1&email=...`) deep-links to the OTP verification screen without auto-verifying on `GET`.
   - **Two independent gates**: `loginHandler` checks (1) `email_verified === true` (returning `403 EMAIL_NOT_VERIFIED` with `emailVerified: false`) and (2) `active === true` (returning `403 ACCOUNT_PENDING_APPROVAL` with `emailVerified: true`).
   - **Delivery failure handling**: If email sending fails on signup, the account remains created with `email_verified: false` (no entry permit) and `email_otp_last_sent_at` is cleared so retries are not blocked by the 60-second resend cooldown.
2. **Backend updates (`Abdullah-Haroon-School`)**:
   - Installed `nodemailer` and `@types/nodemailer`.
   - Updated `models/user.model.ts` to support roles `"admin" | "staff" | "teacher" | "cashier" | "student"` and added `email_verified`, `email_verified_at`, `email_otp_hash`, `email_otp_salt`, `email_otp_expires_at`, `email_otp_attempts`, and `email_otp_last_sent_at`.
   - Created `services/email.service.ts` supporting both Resend HTTPS API (`RESEND_API_KEY`) and SMTP (`SMTP_HOST`/`SMTP_USER`/`SMTP_PASS`) with branded HTML/plain-text OTP + verification link emails.
   - Updated `controllers/auth.controller.ts` and `routes/auth.route.ts` with `verifyEmailOtpHandler` (`POST /api/auth/verify-email`), `resendVerificationHandler` (`POST /api/auth/resend-verification`), updated `signupHandler` / `loginHandler` / `updateUserAccessHandler`, and full `Security` audit trail logging.
   - Updated `Abdullah-Haroon-School/.env.example` with `FRONTEND_URL`, Resend, and SMTP variables.
3. **Frontend updates (`abdullah-haroon-school-frontend`)**:
   - Updated `utils/auth.ts` and `app/api/auth/login/route.ts` to support all 5 roles and pass through `code` / `emailVerified` on `403` responses.
   - Created rate-limited server routes `app/api/auth/verify-email/route.ts` and `app/api/auth/resend-verification/route.ts`.
   - Upgraded `app/login/page.tsx` with 3 modes (`login`, `signup`, `verify`), deep-link query support (`?verify=1&email=...`), a live `01:00` countdown timer, and the conditional `"Verify Your Account"` button shown only when an unverified account attempts sign in (never shown to verified users).
4. **Provisioned requested `school_users` accounts**:
   - Promoted existing `bsse2580127@szabist.pk` to `role: "admin"`, `active: true`, `email_verified: true`, and claimed `AUTH_BOOTSTRAP_ADMIN` lock in `system_counters`.
   - Upserted 3 pre-verified demo login accounts in `school_users` (`student.demo@lnhschool.edu.pk` [`student`], `teacher.demo@lnhschool.edu.pk` [`teacher`], `cashier.demo@lnhschool.edu.pk` [`cashier`]), all `active: true` and `email_verified: true`. *(Passwords intentionally omitted from PHR per security rules.)*

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/models/user.model.ts` (+ compiled outputs) | Modified | Expanded roles (`admin`, `staff`, `teacher`, `cashier`, `student`) and added email OTP verification fields. |
| `Abdullah-Haroon-School/services/email.service.ts` (+ compiled outputs) | Created | Dual Resend/SMTP verification email sender with 6-digit OTP and `/login?verify=1` link. |
| `Abdullah-Haroon-School/controllers/auth.controller.ts` (+ compiled outputs) | Modified | Implemented 60s salted-HMAC OTP generation/verification, 3-attempt cap, 60s resend cooldown, dual login gates, and security audit logging. |
| `Abdullah-Haroon-School/routes/auth.route.ts` (+ compiled outputs) | Modified | Mounted `POST /verify-email` and `POST /resend-verification`. |
| `Abdullah-Haroon-School/package.json` & `package-lock.json` | Modified | Added `nodemailer` and `@types/nodemailer`. |
| `Abdullah-Haroon-School/.env.example` | Modified | Documented `FRONTEND_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, and `SMTP_*` variables. |
| `abdullah-haroon-school-frontend/utils/auth.ts` | Modified | Expanded `UserRole` in `SessionPayload` and `createSignedSessionToken`. |
| `abdullah-haroon-school-frontend/app/api/auth/login/route.ts` | Modified | Forwarded `code`/`emailVerified` for unverified login responses and preserved all 5 roles in signed session cookies. |
| `abdullah-haroon-school-frontend/app/api/auth/verify-email/route.ts` | Created | Rate-limited Next.js route proxying 6-digit OTP verification to backend. |
| `abdullah-haroon-school-frontend/app/api/auth/resend-verification/route.ts` | Created | Rate-limited Next.js route proxying verification link/OTP resend to backend. |
| `abdullah-haroon-school-frontend/app/login/page.tsx` | Modified | Added OTP verification view with 1-minute countdown, deep-link support, and conditional `"Verify Your Account"` button for unverified users only. |
| `PHR/records/PHR-0016-implement-phr-0015-email-verification-with-6-digit-1-minute-.prompt.md` | Created | Recorded implementation and user provisioning per PHR governance policy. |
| `PHR/INDEX.md` | Modified | Appended PHR-0016 entry to the master PHR index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - `npm run build --prefix "Abdullah-Haroon-School"` (`tsc`) — passed with exit code `0` (0 errors).
  - `npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit` — passed with exit code `0` (0 errors).
  - `npm run build --prefix "abdullah-haroon-school-frontend"` — passed with exit code `0`; compiled cleanly and generated all 22/22 routes.
- **Commands / Probes**:
  - Unit verified compiled OTP helpers (`generateSixDigitOtp`, `generateOtpSalt`, `hashOtp`, `verifyOtpHash`, `OTP_TTL_MS === 60000`, `OTP_MAX_ATTEMPTS === 3`, `RESEND_COOLDOWN_MS === 60000`): **ALL PASS (8/8)**.
- **Production DB Hygiene**: Official student, teacher, class fee, voucher, and financial collections were **not** touched. Only the `school_users` auth collection was updated per the explicit user request (promoting `bsse2580127@szabist.pk` to pre-verified `admin` and upserting the 3 requested pre-verified Student/Teacher/Cashier demo login accounts).

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: To deliver live verification emails for future self-signups, configure either `RESEND_API_KEY` + `EMAIL_FROM` or `SMTP_HOST` + `SMTP_PORT` + `SMTP_USER` + `SMTP_PASS` + `EMAIL_FROM` along with `FRONTEND_URL`, `AUTH_SECRET`, and `BACKEND_API_SECRET` in local `.env`/`.env.local` and Vercel.
- **Follow-ups**:
  1. Configure email provider credentials (SMTP or Resend) and `AUTH_SECRET` / `BACKEND_API_SECRET` in `.env` / Vercel, then deploy both backend and frontend.
  2. Optionally implement role-based UI access restrictions per role (`admin`, `teacher`, `cashier`, `student`) if different portals/menus are desired for each role.
