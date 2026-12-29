---
id: PHR-0032
title: "Audit PHR-0031 Role Ledger and Blueprint Remediation"
stage: audit
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T16:42:55+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0032-audit-phr-0031-role-ledger-and-blueprint-remediation.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0031 Role Ledger and Blueprint Remediation\" --stage audit --scope ecosystem --actor \"Copilot\" --tags \"audit,rbac,security,ledger-isolation,blueprint,ecosystem\" --prompt \"Audit PHR-0031 fully and deeply\""
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only"
tags: ["audit", "rbac", "security", "ledger-isolation", "blueprint", "ecosystem"]
---

# PHR-0032: Audit PHR-0031 Role Ledger and Blueprint Remediation

## User Prompt

> Audit PHR-0031 fully and deeply

---

## Action Summary

Audited PHR-0031 against the live Express route/controller guards, Next.js BFF RBAC matrix, user schema index startup, repository blueprint, builds, and live MongoDB state. PHR-0031 closes the previously identified Teacher/Staff ledger and `/api/data/fee/*` bypasses and publishes the canonical blueprint. The live partial unique index is now present. The audit found no implementation bypass in the remediated surfaces, but found a documentation-level ambiguity around Staff visibility of master fee/category fields and a deployment/restart caveat for server index enforcement.

---

## Detailed Actions Taken

1. Reviewed PHR-0031 frontmatter, summary, file ledger, verification claims, risks, and follow-ups.
2. Traced ledger authorization through BFF, `/api/data` middleware, route guard, and ledger controller.
3. Traced legacy `/api/data/fee/*` routing and role checks.
4. Verified repository blueprint content and live MongoDB index/account state.
5. Rebuilt backend and frontend.
6. Recorded PHR-0032 and indexed it.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0031-remediate-phr-0030-close-teacher-and-staff-student-ledger-an.prompt.md` | Reviewed | Audited PHR-0031 remediation claims and evidence. |
| `PHR/records/PHR-0032-audit-phr-0031-role-ledger-and-blueprint-remediation.prompt.md` | Created | Recorded deep audit findings and verification. |
| `PHR/INDEX.md` | Modified | Added PHR-0032 to the PHR master index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - Backend `npm run build --prefix "Abdullah-Haroon-School"` passed.
  - Frontend `npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit` passed.
  - Frontend `npm run build --prefix "abdullah-haroon-school-frontend"` passed and generated 25/25 routes.
- **Commands / Probes**:
  - Read-only live account/index verification passed.
  - Read-only route, controller, BFF, middleware, model-index, and blueprint tracing passed.
- **Production DB Hygiene**: Confirmed no production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed with a low-priority clarification
- **Risks / Notes**:
  - **Resolved:** The Teacher and Staff fee-ledger bypass is blocked in Next.js BFF, `/api/data` middleware, route guard, and controller.
  - **Resolved:** Legacy `/api/data/fee/*` alias routes are protected by route-level role guards and the `/api/data` role custom-check.
  - **Resolved:** The canonical role blueprint now exists at `docs/ROLE_PAGE_DESIGN_BLUEPRINT.md`.
  - **Positive:** Live MongoDB verification confirms the partial unique GR index is present, with 0 duplicate bindings and 0 orphaned bindings.
  - **Low:** Staff `canViewStudentFinancials` still allows monthly fee/category fields to appear in the `/students` UI, while the blueprint describes Staff as admissions/attendance with "zero financial ledgers or billing." This is not a ledger/API bypass, but the exact master-field policy should be clarified: Staff may need category/monthly fee for admissions, or those fields should be hidden.
  - **Low:** `ensureDbConnection` calls `ensureUserAuthIndexes()` on protected API requests. This guarantees startup on first DB use, but deployed processes must still be restarted/re-deployed once to activate the startup function and index creation.
  - **Positive:** The demo Student remains unbound, and binding is limited to currently Active official student records.
- **Follow-up Questions**:
  1. Should Staff see Category and Monthly Fee in the Admissions Registry, or should Staff be strictly academic-only like Teacher while retaining admissions mutations?
  2. Should a deployment health/startup check explicitly verify the unique GR index instead of relying on first protected request execution?
