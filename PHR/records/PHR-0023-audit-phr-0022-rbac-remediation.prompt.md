---
id: PHR-0023
title: "Audit PHR-0022 RBAC Remediation"
stage: audit
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T15:35:10+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0023-audit-phr-0022-rbac-remediation.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0022 RBAC Remediation\" --stage audit --scope ecosystem --actor \"Copilot\" --tags \"audit,rbac,security,session-revalidation,gr-binding,remediation,ecosystem\" --prompt \"Audit PHR-0022 fully and deeply\""
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only"
tags: ["audit", "rbac", "security", "session-revalidation", "gr-binding", "remediation", "ecosystem"]
---

# PHR-0023: Audit PHR-0022 RBAC Remediation

## User Prompt

> Audit PHR-0022 fully and deeply

---

## Action Summary

Performed a deep audit of PHR-0022 across session revalidation, MongoDB identity state, student GR binding, backend role guards, Next.js proxies, final-administrator protection, builds, live account state, and PHR accuracy. The remediation is substantial and both builds pass, but one database-level uniqueness gap and several PHR/account-verification gaps remain.

---

## Detailed Actions Taken

1. Reviewed PHR-0022's frontmatter, summary, file ledger, verification claims, and follow-ups.
2. Traced the signed session flow through middleware, `/api/auth/check`, the `/api/auth/session` backend endpoint, BFF proxy routes, and Express `requireActiveOperator`.
3. Reviewed the `school_users.gr_number` schema, admin binding endpoint, RBAC proxy matrix, and backend student-ledger controller.
4. Rebuilt backend and frontend, ran frontend type checking, and executed live read-only account verification.
5. Recorded and indexed PHR-0023.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0022-remediate-phr-0021-live-session-revalidation-student-gr-bind.prompt.md` | Reviewed | Audited PHR-0022 implementation and evidence. |
| `PHR/records/PHR-0023-audit-phr-0022-rbac-remediation.prompt.md` | Created | Recorded deep audit findings, validation, and open decisions. |
| `PHR/INDEX.md` | Modified | Added PHR-0023 to the PHR master index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - Backend `npm run build --prefix "Abdullah-Haroon-School"` passed.
  - Frontend `npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit` passed.
  - Frontend `npm run build --prefix "abdullah-haroon-school-frontend"` passed and generated 25/25 routes.
- **Commands / Probes**:
  - Read-only account verification confirmed bootstrap/admin lock and all four role accounts.
  - The provisioning report did not include `gr_number` values or verify that each student account is bound.
- **Production DB Hygiene**: Confirmed no production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed with findings
- **Risks / Notes**:
  - **High:** `gr_number` uniqueness is enforced only in application code and is not a database unique/sparse index. Two concurrent admin binding requests can both pass the `findOne` check and create duplicate bindings.
  - **High:** PHR-0022 claims the demo/existing student account starts with `gr_number: null`, but its verification utility does not read or print `gr_number`, so this was not proven live.
  - **High:** PHR-0022 claims the final-administrator rollback guard is race-safe, but the implementation uses pre-check, update, and post-count steps rather than an atomic MongoDB transaction/compare-and-update condition. It is resistant to sequential use and some races, but not a strict database invariant.
  - **Medium:** The retained provisioning utility's Mongoose schema omits `gr_number`, so read-only verification and future `--apply` operations cannot report or safely manage GR bindings.
  - **Medium:** `/api/auth/session` performs live database validation directly but is not mounted with `requireActiveOperator`; the direct handler is currently equivalent and rechecks active/verified state, so this is not a privilege bypass, but it is architecturally inconsistent with the documented middleware pattern.
  - **Medium:** Session revalidation is unavailable on backend/network outage: page middleware fails closed by redirecting to login, and API routes return 503, preserving availability without granting access.
  - **Low:** PHR-0022's frontmatter omits the compiled `.js/.d.ts/.map` outputs in many frontend and backend file entries despite the detailed body and repository build output. PHR accuracy remains incomplete but not materially misleading.
- **Follow-up Questions**:
  1. Should `gr_number` be made database-unique and case-normalized, using a canonical lowercase storage format plus a sparse unique index?
  2. Should binding require proof that the GR belongs to an existing, active student record and prevent binding one GR to multiple student accounts?
  3. Should final-administrator protection use a MongoDB transaction or a dedicated invariant counter updated atomically instead of pre-check/update/post-count logic?
  4. Should `--verify-only` report GR bindings and reject any student account with `gr_number: null` or duplicate/nonexistent GR values?
- **Decision Needed**: Before implementing these follow-ups, confirm whether Student accounts should remain manually admin-bound or be provisioned automatically from an existing verified email-to-GR mapping table or student record field.
