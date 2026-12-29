---
id: PHR-0013
title: "Audit and Remediate PHR-0012 Auth Security, Signup Approval, Login UI Bug, and Backend Build"
stage: bugfix
scope: ecosystem
date: 2026-12-26
timestamp: 2026-12-26T17:29:15+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0013-audit-and-remediate-phr-0012-auth-security-signup-approval-l.prompt.md"
files_modified:
  - "PHR/INDEX.md"
  - "Abdullah-Haroon-School/models/counter.model.ts"
  - "Abdullah-Haroon-School/models/counter.model.js"
  - "Abdullah-Haroon-School/models/counter.model.d.ts"
  - "Abdullah-Haroon-School/models/counter.model.js.map"
  - "Abdullah-Haroon-School/models/counter.model.d.ts.map"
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
  - "Abdullah-Haroon-School/index.ts"
  - "Abdullah-Haroon-School/index.js"
  - "Abdullah-Haroon-School/index.js.map"
  - "Abdullah-Haroon-School/index.d.ts.map"
  - "abdullah-haroon-school-frontend/utils/auth.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/login/route.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/signup/route.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/check/route.ts"
  - "abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts"
  - "abdullah-haroon-school-frontend/app/login/page.tsx"
files_deleted: []
commands_run:
  - "git status --short"
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node PHR/scripts/create-phr.mjs --title \"Audit and Remediate PHR-0012 Auth Security, Signup Approval, Login UI Bug, and Backend Build\" --stage bugfix --scope ecosystem --actor \"Antigravity\" --tags \"security,auth,bugfix,audit,ecosystem\" --prompt \"Check the latest PHR / yes\""
tags: ["security", "auth", "bugfix", "audit", "ecosystem"]
---

# PHR-0013: Audit and Remediate PHR-0012 Auth Security, Signup Approval, Login UI Bug, and Backend Build

## User Prompt

> Check the latest PHR / yes

---

## Action Summary

Audited `PHR-0012` and its MongoDB-backed login/signup implementation across both `Abdullah-Haroon-School` and `abdullah-haroon-school-frontend`, identifying critical security and functional bugs: unrestricted public self-signup granting immediate portal access, an initial admin race condition, unauthenticated direct backend `/api/auth/*` access, a permanently disabled Sign In button after signup in `app/login/page.tsx`, missing authentication audit logging, dead `501 /api/auth/me`, missing `BACKEND_URL` fallback, and a failing backend `tsc` build in `models/counter.model.ts`. Remediated all issues and verified clean zero-error builds on both backend and frontend.

---

## Detailed Actions Taken

1. **Audited `PHR-0012` accuracy**: Noted that `PHR-0012` recorded `scope: school-frontend` despite backend modifications, listed untouched `app/api/auth/check/route.ts` in frontmatter, omitted emitted backend `.js`/`.d.ts`/`.map` files, and marked `Risks / Notes` and `Follow-ups` as `None`. Preserved historical `PHR-0012` unmodified per immutability rules and logged this audit + remediation in `PHR-0013`.
2. **Locked down signup & eliminated bootstrap race condition (`models/counter.model.ts`, `controllers/auth.controller.ts`)**:
   - Fixed `Counter: Model<ICounter>` typing in `models/counter.model.ts`, resolving the 3 pre-existing Mongoose v9 TypeScript build errors.
   - Added atomic `claimBootstrapAdminLock()` / `releaseBootstrapAdminLock()` so only the first account in an empty `school_users` collection becomes an active `admin`.
   - All subsequent signups are created with `{ role: "staff", active: false }` (pending administrator approval) and cannot sign in until activated by an administrator.
   - Added DB-verified administrator-only endpoints `GET /api/auth/users` and `PATCH /api/auth/users/:id` (blocking self-demotion/self-deactivation), replacing the dead `501 GET /api/auth/me` route.
3. **Hardened backend auth routes & linked central `AuditLog` (`index.ts`, `controllers/auth.controller.ts`, `routes/auth.route.ts`)**:
   - Enforced `requireApiAuth` (`BACKEND_API_SECRET`) on `/api/auth` so external clients cannot call backend auth directly or bypass Next.js brute-force protection.
   - Added dummy `bcrypt.compare` on unrecognized emails to prevent timing-based account enumeration.
   - Linked `USER_ADMIN_BOOTSTRAPPED`, `USER_SIGNUP_PENDING_APPROVAL`, `USER_LOGIN_SUCCESS`, `USER_LOGIN_FAILED`, `USER_LOGIN_BLOCKED_INACTIVE`, and `USER_ACCESS_UPDATED` to `recordAuditEvent` (`action_category: "Security"`).
4. **Fixed frontend login UI bug & hardened frontend auth routes (`app/login/page.tsx`, `utils/auth.ts`, `app/api/auth/*`, `app/api/proxy/[...path]/route.ts`)**:
   - Fixed permanently disabled submit button after signup by replacing `disabled={loading || Boolean(successMessage)}` with `disabled={loading || redirecting}` and clearing errors on input change.
   - Added `role` to `SessionPayload` and forwarded `X-Operator-Role` in `/api/proxy/[...path]`.
   - Updated `/api/auth/login` and `/api/auth/signup` to send `Authorization: Bearer <BACKEND_API_SECRET>`, fall back to `NEXT_PUBLIC_BACKEND_URL` when `BACKEND_URL` is absent, and enforce per-IP rate limiting on signup (5 attempts / 15 min) while only penalizing login `401` responses.
   - Upgraded `/api/auth/check` to return `{ authenticated, user: { id, name, role } }`.
5. **Compiled and verified**: Ran `npm run build` on `Abdullah-Haroon-School` (0 errors, regenerating `.js`/`.d.ts`/`.map` artifacts), `npx tsc --noEmit` on frontend (0 errors), and `npm run build` on `abdullah-haroon-school-frontend` (20/20 routes generated cleanly).

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/models/counter.model.ts` (+ `.js`/`.d.ts`/`.map`) | Modified | Fixed `Model<ICounter>` Mongoose typing (`tsc` build now passes with 0 errors) and added atomic `claimBootstrapAdminLock` / `releaseBootstrapAdminLock`. |
| `Abdullah-Haroon-School/controllers/auth.controller.ts` (+ `.js`/`.d.ts`/`.map`) | Modified | Added pending-approval signup, atomic first-admin bootstrap, dummy bcrypt timing protection, `AuditLog` integration, and DB-verified admin `listUsersHandler` / `updateUserAccessHandler`. |
| `Abdullah-Haroon-School/routes/auth.route.ts` (+ `.js`/`.d.ts`/`.map`) | Modified | Replaced dead `501 GET /me` with `GET /users` and `PATCH /users/:id`. |
| `Abdullah-Haroon-School/index.ts` (+ `.js`/`.map`) | Modified | Protected `/api/auth` with `requireApiAuth` (`BACKEND_API_SECRET`) in addition to rate limiting. |
| `abdullah-haroon-school-frontend/utils/auth.ts` | Modified | Added `role` (`"admin" | "staff"`) to `SessionPayload` and `createSignedSessionToken`. |
| `abdullah-haroon-school-frontend/app/api/auth/login/route.ts` | Modified | Added `BACKEND_API_SECRET` Bearer auth, `NEXT_PUBLIC_BACKEND_URL` fallback, `role` in session cookie, and 401-only failure counting. |
| `abdullah-haroon-school-frontend/app/api/auth/signup/route.ts` | Modified | Added IP rate limiting (5/15m), `BACKEND_API_SECRET` Bearer auth, and `NEXT_PUBLIC_BACKEND_URL` fallback. |
| `abdullah-haroon-school-frontend/app/api/auth/check/route.ts` | Modified | Returned authenticated session `user` metadata (`id`, `name`, `role`). |
| `abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts` | Modified | Forwarded `X-Operator-Role` header alongside `X-Operator-Id` and `X-Operator-Name`. |
| `abdullah-haroon-school-frontend/app/login/page.tsx` | Modified | Fixed permanently disabled Sign In button after signup using `redirecting` state, surfaced approval notice, and aligned portal branding. |
| `PHR/records/PHR-0013-audit-and-remediate-phr-0012-auth-security-signup-approval-l.prompt.md` | Created | Recorded audit findings and full remediation per PHR governance policy. |
| `PHR/INDEX.md` | Modified | Appended PHR-0013 entry to the master PHR index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - `npm run build --prefix "Abdullah-Haroon-School"` (`tsc`) — passed with exit code `0` (0 errors; previously failing on `counter.model.ts`).
  - `npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit` — passed with exit code `0` (0 errors).
  - `npm run build --prefix "abdullah-haroon-school-frontend"` — passed with exit code `0`; compiled cleanly and generated all 20/20 routes.
- **Commands / Probes**: Read-only `git status --short` audit against `PHR-0012`.
- **Production DB Hygiene**: Confirmed zero production database connections, mutations, or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: Both `AUTH_SECRET` (frontend) and matching `BACKEND_API_SECRET` (frontend + backend) must be configured in local `.env` / `.env.local` and Vercel environment variables before deploying; otherwise `/api/auth/*` and `/api/proxy/*` fail closed with HTTP `503`.
- **Follow-ups**:
  1. Verify `AUTH_SECRET` and `BACKEND_API_SECRET` are set in both Vercel projects and local env files before deploying.
  2. Optionally add a simple Admin User Approval screen in the frontend calling `GET /api/auth/users` and `PATCH /api/auth/users/:id` so admins can activate pending staff accounts directly from the UI.
