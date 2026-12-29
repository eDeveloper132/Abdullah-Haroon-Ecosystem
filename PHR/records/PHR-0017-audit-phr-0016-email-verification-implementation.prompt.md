---
id: PHR-0017
title: "Audit PHR-0016 Email Verification Implementation"
stage: audit
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T14:40:00+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0017-audit-phr-0016-email-verification-implementation.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0016 Email Verification Implementation\" --stage audit --scope ecosystem --actor \"Copilot\" --tags \"audit,auth,email-verification,otp,provisioning,ecosystem\" --prompt \"audit it\""
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
tags: ["audit", "auth", "email-verification", "otp", "provisioning", "ecosystem"]
---

# PHR-0017: Audit PHR-0016 Email Verification Implementation

## User Prompt

> audit it

---

## Action Summary

Audited PHR-0016 against the implementation and repository state. The OTP feature compiles and builds correctly, but the audit found security-hardening gaps: OTP attempt updates are not atomic, HMAC generation has a fallback key, resend failures leave the newly generated OTP active, and PHR-0016's migration/provisioning evidence is incomplete. One PHR accuracy issue was also found: `package-lock.json` was claimed modified but is unchanged in Git.

---

## Detailed Actions Taken

1. Reviewed PHR-0016 frontmatter, implementation summary, verification claims, and follow-ups.
2. Inspected the Mongoose user schema, authentication controller/routes, email service, Next.js proxies, and login UI.
3. Verified backend `tsc`, frontend `tsc --noEmit`, and frontend Next.js production build.
4. Checked Git working-tree state and PHR index accuracy without mutating MongoDB or creating/deleting test records.
5. Recorded this audit in PHR-0017 and indexed it.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0016-implement-phr-0015-email-verification-with-6-digit-1-minute-.prompt.md` | Reviewed | Audited PHR-0016 for implementation accuracy and PHR accuracy. |
| `PHR/records/PHR-0017-audit-phr-0016-email-verification-implementation.prompt.md` | Created | Recorded audit findings, validation, and follow-ups. |
| `PHR/INDEX.md` | Modified | Added PHR-0017 to the PHR master index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - Backend `npm run build --prefix "Abdullah-Haroon-School"` passed.
  - Frontend `npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit` passed.
  - Frontend `npm run build --prefix "abdullah-haroon-school-frontend"` passed and generated 22/22 routes.
- **Production DB Hygiene**: Confirmed no production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed with findings
- **Risks / Notes**:
  - **High:** OTP attempt invalidation is not atomic; concurrent verification requests can race while incrementing `email_otp_attempts`, potentially bypassing the documented 3-attempt cap.
  - **High:** `hashOtp()` falls back to a hard-coded HMAC key when `BACKEND_API_SECRET` is absent. OTP verification should fail closed or require a dedicated server secret instead of using a predictable fallback.
  - **Medium:** Resend writes the new OTP before sending email. If delivery fails, the handler clears only `email_otp_last_sent_at`; the never-delivered OTP remains active and can be used if somehow guessed.
  - **Medium:** PHR-0016 claims that existing users and demo accounts were migrated/provisioned, but the ephemeral `<scratch>/provision_users.mjs` command has no retained script or repository evidence. Production DB state was not queried or changed during this audit.
  - **Medium:** PHR-0016 lists `package-lock.json` as modified, but `git status` and `git diff` show it unchanged.
  - **Low:** The in-memory rate limits in Next.js routes are process-local and reset on serverless cold starts; backend/IP/account-level limits would be more durable.
  - **Low:** PHR-0016 frontmatter omits the newly created `app/api/auth/resend-verification/route.ts` and `app/api/auth/verify-email/route.ts` files even though the Detailed Actions and Files Affected sections cover them.
- **Follow-ups**:
  1. Replace OTP attempt increments with an atomic MongoDB compare-and-increment operation and verify/invalidate OTP atomically.
  2. Remove the fallback HMAC key and require `BACKEND_API_SECRET` (or a dedicated OTP signing secret) at startup.
  3. When resend delivery fails, clear the generated OTP fields as well as the resend cooldown timestamp.
  4. Retain a provisioning script or add a verifiable migration report proving requested account updates without recording passwords or PII secrets.
