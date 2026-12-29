---
id: PHR-0025
title: "Audit PHR-0024 Database GR and Admin Invariants"
stage: audit
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T15:50:10+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0025-audit-phr-0024-database-gr-and-admin-invariants.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0024 Database GR and Admin Invariants\" --stage audit --scope ecosystem --actor \"Copilot\" --tags \"audit,security,gr-binding,admin-invariant,mongodb-index,ecosystem\" --prompt \"Audit PHR-0024 fully and deeply\""
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only"
tags: ["audit", "security", "gr-binding", "admin-invariant", "mongodb-index", "ecosystem"]
---

# PHR-0025: Audit PHR-0024 Database GR and Admin Invariants

## User Prompt

> Audit PHR-0024 fully and deeply

---

## Action Summary

Performed a deep audit of PHR-0024 against the Mongoose schema, counter lock, authentication controller, middleware, provisioning utility, live MongoDB state, and both builds. PHR-0024 correctly implements application validation and transaction/planning safeguards, and the live database currently has no duplicate or orphaned GR bindings. However, the database partial unique index is not yet present, the live account remains unbound, and transaction fallback behavior has one potentially serious standalone-MongoDB lock limitation.

---

## Detailed Actions Taken

1. Reviewed PHR-0024 frontmatter, summary, file ledger, verification, risks, and follow-ups.
2. Traced the normalized GR schema, pre-validation hook, partial unique index, official Student lookup, and duplicate handling.
3. Traced transaction, counter lock, final-admin invariant, standalone fallback, unified session middleware, and `/api/auth/session`.
4. Rebuilt backend and frontend and ran read-only MongoDB verification.
5. Recorded and indexed PHR-0025.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0024-remediate-phr-0023-db-unique-partial-gr-index-official-stude.prompt.md` | Reviewed | Audited PHR-0024 implementation claims and live database evidence. |
| `PHR/records/PHR-0025-audit-phr-0024-database-gr-and-admin-invariants.prompt.md` | Created | Recorded audit findings and follow-up questions. |
| `PHR/INDEX.md` | Modified | Added PHR-0025 to the PHR master index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - Backend `npm run build --prefix "Abdullah-Haroon-School"` passed.
  - Frontend `npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit` passed.
  - Frontend `npm run build --prefix "abdullah-haroon-school-frontend"` passed and generated 25/25 routes.
- **Commands / Probes**:
  - Live verification confirmed 4 accounts and 0 duplicate/orphaned bindings.
  - Live verification confirmed the demo student is unbound.
  - Live verification confirmed the partial unique index is currently absent.
- **Production DB Hygiene**: Confirmed no production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed with findings
- **Risks / Notes**:
  - **High / deployment-blocking:** The database has not yet created `uniq_school_users_gr_number_normalized`; application checks currently provide only the uniqueness pre-check. The backend must boot with Mongoose autoIndex enabled or receive an explicit migration before deployment is considered complete.
  - **High:** The standalone MongoDB fallback skips the transaction and acquires no serialized lock, so PHR-0024's concurrent final-admin protection is not guaranteed outside Atlas/replicaset deployments.
  - **Medium:** Binding verifies that a GR exists in `students`, but it does not require the student record to be `Active`. A `Left` or archived student may be bound unless product policy intends to allow historical ledger access.
  - **Medium:** GR display and normalization use lowercase normalization but preserve display case canonically from the Student record. Official Student pre-save normalization to uppercase makes this consistent for normal writes, but legacy records may still have inconsistent formatting.
  - **Medium:** PHR-0024 says "No risks"; live evidence shows the index remains absent and deployment is required.
  - **Positive:** `gr_number_normalized` partial uniqueness schema, official Student record lookup, canonical GR storage, duplicate-key handling, live GR verification, unified session guard, and final-admin pre/post checks are present and compile.
- **Follow-up Questions**:
  1. Should Student accounts be allowed to bind only to `status: "Active"` records, or should Left/archived student ledgers remain viewable?
  2. Should a deploy-time migration explicitly create the unique partial index and fail startup if index creation conflicts with existing duplicates?
  3. Should local standalone MongoDB intentionally fail closed for admin access mutations instead of using an invariant-only fallback?
  4. Should PHR verification require at least one demo student binding, or is the unbound state intentionally the safe default until the administrator assigns it?
