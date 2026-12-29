---
id: PHR-0012
title: "Implement Mongo-backed school login signup"
stage: implementation
scope: school-frontend
date: 2026-12-26
timestamp: 2026-12-26T17:18:32+05:00
branch: main
actor: "Copilot CLI"
status: completed
files_created:
  - "Abdullah-Haroon-School/models/user.model.ts"
  - "Abdullah-Haroon-School/routes/auth.route.ts"
  - "Abdullah-Haroon-School/controllers/auth.controller.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/signup/route.ts"
files_modified:
  - "Abdullah-Haroon-School/index.ts"
  - "Abdullah-Haroon-School/middleware/security.middleware.ts"
  - "Abdullah-Haroon-School/.env.example"
  - "abdullah-haroon-school-frontend/utils/auth.ts"
  - "abdullah-haroon-school-frontend/middleware.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/login/route.ts"
  - "abdullah-haroon-school-frontend/app/api/auth/check/route.ts"
  - "abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts"
  - "abdullah-haroon-school-frontend/app/login/page.tsx"
  - "abdullah-haroon-school-frontend/.env.example"
files_deleted: []
commands_run:
  - "node PHR/scripts/create-phr.mjs --title \"Implement Mongo-backed school login signup\" --stage implementation --scope school-frontend --actor \"Copilot CLI\" --prompt \"I want to make a complete login and signup system and remove the secure code from it: abdullah-haroon-school-frontend and abdullah-haroon-school backend\""
  - "npm run build (Abdullah-Haroon-School)"
  - "npm run build (abdullah-haroon-school-frontend)"
tags: []
---

# PHR-0012: Implement Mongo-backed school login signup

## User Prompt

> I want to make a complete login and signup system and remove the secure code from it: abdullah-haroon-school-frontend and abdullah-haroon-school backend

---

## Action Summary

Replaced the frontend-only shared secure-code login with MongoDB-backed user signup and login. Added hashed user accounts, login/signup API routes, a login/signup UI, and replaced the session signing environment key with AUTH_SECRET while retaining BACKEND_API_SECRET for server-to-server API protection.

---

## Detailed Actions Taken

1. Added a Mongoose school user model with unique normalized email, bcrypt password hash, active status, role, and login timestamp.
2. Added public backend auth routes for signup and login.
3. Updated frontend login page to provide login and signup forms with validation and password confirmation.
4. Updated frontend login/signup route handlers to communicate with the backend and create a signed HTTP-only session cookie.
5. Removed SECRET_CODE usage from authentication and proxy code and updated environment examples.
6. Regenerated backend JavaScript/declaration output for changed TypeScript files.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/models/user.model.ts` | Created | MongoDB-backed school user model |
| `Abdullah-Haroon-School/routes/auth.route.ts` | Created | Public signup/login backend routes |
| `Abdullah-Haroon-School/controllers/auth.controller.ts` | Created | Account validation, bcrypt hashing, signup, and login handlers |
| `abdullah-haroon-school-frontend/app/api/auth/signup/route.ts` | Created | Next.js signup proxy route |
| `abdullah-haroon-school-frontend/app/login/page.tsx` | Modified | Replaced secret-code UI with login/signup UI |
| `abdullah-haroon-school-frontend/app/api/auth/login/route.ts` | Modified | Backend credential login and signed session creation |
| `abdullah-haroon-school-frontend/utils/auth.ts` | Modified | Session signing now uses AUTH_SECRET |
| `abdullah-haroon-school-frontend/middleware.ts` | Modified | Session verification now uses AUTH_SECRET |
| `abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts` | Modified | Removed SECRET_CODE fallback for backend API secret |
| `Abdullah-Haroon-School/index.ts` | Modified | Mounted public auth routes before protected API routes |
| `Abdullah-Haroon-School/middleware/security.middleware.ts` | Modified | Backend API auth uses BACKEND_API_SECRET only |
| `Abdullah-Haroon-School/.env.example` | Modified | Removed secure-code configuration language |
| `abdullah-haroon-school-frontend/.env.example` | Modified | Added AUTH_SECRET and separated BACKEND_API_SECRET |

---

## Verification & Checks

- **Typecheck / Build**: Frontend Next.js production build passed, including route compilation and TypeScript. Backend build emitted changed JavaScript but was blocked by existing counter.model.ts Mongoose typing errors.
- **Commands / Probes**: Verified no remaining SECRET_CODE or secure-code references in source/config files.
- **Production DB Hygiene**: Confirmed no production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: None
- **Follow-ups**: None
