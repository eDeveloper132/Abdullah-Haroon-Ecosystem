---
id: PHR-0031
title: "Remediate PHR-0030 Close Teacher and Staff Student Ledger and Fee Alias Bypass and Publish Repository Role Blueprint"
stage: bugfix
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T16:41:07+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "docs/ROLE_PAGE_DESIGN_BLUEPRINT.md"
  - "PHR/records/PHR-0031-remediate-phr-0030-close-teacher-and-staff-student-ledger-an.prompt.md"
files_modified:
  - "Abdullah-Haroon-School/controllers/data.controller.ts"
  - "Abdullah-Haroon-School/controllers/data.controller.js"
  - "Abdullah-Haroon-School/controllers/data.controller.js.map"
  - "Abdullah-Haroon-School/controllers/data.controller.d.ts.map"
  - "Abdullah-Haroon-School/index.ts"
  - "Abdullah-Haroon-School/index.js"
  - "Abdullah-Haroon-School/index.js.map"
  - "Abdullah-Haroon-School/index.d.ts.map"
  - "Abdullah-Haroon-School/routes/data.route.ts"
  - "Abdullah-Haroon-School/routes/data.route.js"
  - "Abdullah-Haroon-School/routes/data.route.js.map"
  - "Abdullah-Haroon-School/routes/data.route.d.ts.map"
  - "abdullah-haroon-school-frontend/utils/rbac.ts"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "node --experimental-strip-types -e \"...PHR-0030 Teacher/Staff ledger and fee-alias bypass closure assertions...\""
  - "node -e \"...Express ledger role guard assertions...\""
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Remediate PHR-0030 Close Teacher and Staff Student Ledger and Fee Alias Bypass and Publish Repository Role Blueprint\" --stage bugfix --scope ecosystem --actor \"Antigravity\" --tags \"rbac,security,privacy,ledger-isolation,docs,remediation\" --prompt \"Read PHR 0030 -> Pick answers for yourself after analyzing safest and creative\""
tags: ["rbac", "security", "privacy", "ledger-isolation", "docs", "remediation"]
---

# PHR-0031: Remediate PHR-0030 Close Teacher and Staff Student Ledger and Fee Alias Bypass and Publish Repository Role Blueprint

## User Prompt

> Read PHR 0030 -> Pick answers for yourself after analyzing safest and creative

---

## Action Summary

Closed the Critical Teacher (and Staff) student fee ledger bypass and legacy `/api/data/fee/*` shadow-route exposure identified during `PHR-0030`, and committed the finalized canonical Role-Based Page Design Blueprint inside the repository at `docs/ROLE_PAGE_DESIGN_BLUEPRINT.md`:

1. **Blocked `teacher` and `staff` from `GET /api/data/students/:id/ledger` at 4 Independent Layers**:
   - Next.js BFF Proxy (`abdullah-haroon-school-frontend/utils/rbac.ts`): `teacher` allowed ONLY `GET students` and `GET stats`; `staff` explicitly blocked from `students/:id/ledger` and `fee/*`; `cashier` scoped explicitly to `GET students`, `GET stats`, and `GET students/:id/ledger`.
   - Express `/api/data` Router Guard (`Abdullah-Haroon-School/index.ts`): Mirrors exact subpath allow/deny checks for `teacher`, `staff`, and bound `student`.
   - Express Route Guard (`Abdullah-Haroon-School/routes/data.route.ts`): Explicitly guards `GET /students/:id/ledger` with `requireRole("admin", "cashier", "student")`, and guards legacy `/api/data/fee/*` routes (`POST /fee/upload`, `DELETE /fee/:id` -> `admin` only; `GET /fee/list`, `GET /fee/stats` -> `admin` & `cashier` only).
   - Express Controller Guard (`Abdullah-Haroon-School/controllers/data.controller.ts`): `getStudentLedgerHandler` explicitly rejects any role other than `admin`, `cashier`, or bound `student` with HTTP `403`.
2. **Published Canonical Repository Blueprint (`docs/ROLE_PAGE_DESIGN_BLUEPRINT.md`)**:
   - Stored the complete finalized role-page matrix, all 22 PHR-0028 decisions, PHR-0030 closure notes (including reconciliation of Admin-only `/student-portal` preview), and Phase-2 roadmap (per-class teacher scoping & optional cashier maker-checker queue) inside the repository.

---

## Detailed Actions Taken

1. Hardened `Abdullah-Haroon-School/routes/data.route.ts` with `requireRole` on `/students/:id/ledger` and `/fee/*` legacy alias routes.
2. Tightened `Abdullah-Haroon-School/index.ts` `/api/data` `requireRoleByMethod` `customCheck` for `teacher` (`/^\/(students|stats)\/?$/i`) and `staff` (blocks `/students/:id/ledger` and `/fee/*`).
3. Added explicit controller-level role check (`admin` | `cashier` | bound `student`) inside `getStudentLedgerHandler` in `Abdullah-Haroon-School/controllers/data.controller.ts`.
4. Tightened `canAccessProxyEndpoint` in `abdullah-haroon-school-frontend/utils/rbac.ts` to match all backend `/api/data` restrictions.
5. Created `docs/ROLE_PAGE_DESIGN_BLUEPRINT.md` with complete version-controlled documentation of all finalized role decisions.
6. Rebuilt backend and frontend, ran BFF + Express guard assertion tests, and recorded `PHR-0031`.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/routes/data.route.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Guarded `/students/:id/ledger` (`admin`, `cashier`, `student`) and legacy `/fee/*` alias routes |
| `Abdullah-Haroon-School/index.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Tightened `/api/data` router-level checks blocking `teacher` and `staff` from ledgers and `/fee/*` |
| `Abdullah-Haroon-School/controllers/data.controller.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Added explicit role gate in `getStudentLedgerHandler` (`403` for `teacher` and `staff`) |
| `abdullah-haroon-school-frontend/utils/rbac.ts` | Modified | Restricted `teacher` to `GET students`/`stats` and blocked `staff` from `students/:id/ledger` & `fee/*` |
| `docs/ROLE_PAGE_DESIGN_BLUEPRINT.md` | Created | Canonical repository-committed role-page blueprint covering PHR-0027 through PHR-0031 |
| `PHR/records/PHR-0031-remediate-phr-0030-close-teacher-and-staff-student-ledger-an.prompt.md` | Created | Recorded PHR-0030 remediation and complete file ledger |
| `PHR/INDEX.md` | Modified | Indexed `PHR-0031` |

---

## Verification & Checks

- **Backend Build (`npm run build --prefix "Abdullah-Haroon-School"`)**: Passed (`tsc` exit code 0).
- **Frontend Typecheck (`npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit`)**: Passed (exit code 0).
- **Frontend Production Build (`npm run build --prefix "abdullah-haroon-school-frontend"`)**: Passed (`next build --webpack` exit code 0, 25/25 routes compiled cleanly).
- **BFF & Express Bypass-Closure Assertions**: Passed (`PHR_0030_BYPASS_CLOSURE_ASSERTIONS_PASSED` and `BACKEND_LEDGER_GUARD_ASSERTIONS_PASSED` — confirmed `teacher` and `staff` receive `false`/`403` on `/students/:id/ledger` and `/data/fee/*`, while `admin`, `cashier`, and bound `student` retain exact scoped access).
- **Production DB Hygiene**: Confirmed zero database writes, zero sample records inserted, and zero production student/fee/voucher/user records mutated.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: None. Deploy the updated `Abdullah-Haroon-School` backend (or run locally on port `3500` with `BACKEND_URL=http://localhost:3500`) alongside the frontend so all PHR-0022 through PHR-0031 backend guards are active live.
- **Follow-ups**: Optional Phase 2 enhancements documented in `docs/ROLE_PAGE_DESIGN_BLUEPRINT.md` (per-class teacher assignment + `teacher_id` self-service binding, and optional cashier maker-checker expense approval queue).
