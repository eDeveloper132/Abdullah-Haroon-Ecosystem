---
id: PHR-0014
title: "Plan Email Verification System with 6-Digit 1-Minute Expiring OTP"
stage: plan
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T13:51:43+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0014-plan-email-verification-system-with-6-digit-1-minute-expirin.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "Get-ChildItem -Path \"Abdullah-Haroon-School\",\"abdullah-haroon-school-frontend\" -Recurse -File -Include *.ts,*.tsx,*.json | Where-Object { $_.FullName -notmatch '\\\\(node_modules|\\.next|\\.vercel|dist)\\\\' } | Select-String -Pattern \"nodemailer|resend|smtp|email_verify|otp\" -CaseSensitive:$false"
  - "node PHR/scripts/create-phr.mjs --title \"Plan Email Verification System with 6-Digit 1-Minute Expiring OTP\" --stage plan --scope ecosystem --actor \"Antigravity\" --tags \"plan,auth,email-verification,otp,ecosystem\" --prompt \"...\""
tags: ["plan", "auth", "email-verification", "otp", "ecosystem"]
---

# PHR-0014: Plan Email Verification System with 6-Digit 1-Minute Expiring OTP

## User Prompt

> Now make a plan that I want to build email verification that when user create its account so email will be sent to him/her to verify, when user verifies his/her email address by adding 6 digit otp that expires only in 1 minute. when usr not verifies his/her account on that time so create his/her account but don't enter give enter permit to him/her. Add verify your account button on signin page, if user is verified so don't show that button to him/her, when user click on that button another verification link should be sent to verify account.

---

## Action Summary

Inspected the existing backend and frontend packages and authentication implementation, confirming no email transport or OTP logic is currently installed. Authored an end-to-end architectural and implementation plan covering MongoDB `school_users` schema updates (hashed 6-digit OTP with strict 60-second expiry and 5-attempt cap), verification email delivery with OTP + verification link, unverified login enforcement (`403 EMAIL_NOT_VERIFIED`), conditional `"Verify Your Account"` button on `/login` (hidden for verified users), resend flow with cooldown, and security audit trail logging.

---

## Detailed Actions Taken

1. Scanned `Abdullah-Haroon-School` and `abdullah-haroon-school-frontend` for existing email/SMTP/OTP dependencies or fields (none present).
2. Designed backend changes across `models/user.model.ts`, new `services/email.service.ts`, `controllers/auth.controller.ts` (`signupHandler`, `loginHandler`, `verifyEmailOtpHandler`, `resendVerificationHandler`), `routes/auth.route.ts`, and `.env.example`.
3. Designed frontend changes across new proxy routes `app/api/auth/verify-email/route.ts` and `app/api/auth/resend-verification/route.ts`, `app/api/auth/login/route.ts`, and `app/login/page.tsx` (3-state Login/Signup/Verify UI with 60-second countdown and conditional `"Verify Your Account"` button).
4. Identified two decisions for user sign-off prior to implementation: email delivery provider (SMTP via `nodemailer` vs. Resend API) and interaction between email verification and PHR-0013 admin approval (`active` flag).
5. Recorded the plan in `implementation_plan.md` artifact for user review and indexed `PHR-0014` in `PHR/INDEX.md`.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0014-plan-email-verification-system-with-6-digit-1-minute-expirin.prompt.md` | Created | Recorded email verification planning artifact and open decisions. |
| `PHR/INDEX.md` | Modified | Appended PHR-0014 entry to the master PHR index. |

---

## Verification & Checks

- **Typecheck / Build**: N/A (planning stage — no source code modified).
- **Commands / Probes**: Read-only dependency/source scan confirming no existing email/OTP library installed.
- **Production DB Hygiene**: Confirmed zero production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: Awaiting user confirmation on email provider (SMTP vs. Resend) and whether email verification should preserve PHR-0013 admin activation or auto-activate accounts.
- **Follow-ups**: Execute implementation once the user approves the plan and answers the two open questions.
