---
id: PHR-0004
title: "Full-Stack Security, Financial, and Architecture Audit of School Backend and Frontend"
stage: audit
scope: ecosystem
date: 2026-12-08
timestamp: 2026-12-08T13:56:06+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0004-school-and-frontend-full-audit.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "Read-only parallel codebase audits of Abdullah-Haroon-School and abdullah-haroon-school-frontend"
  - "Direct source verification of critical backend and frontend findings"
  - "node PHR/scripts/create-phr.mjs --title \"Full-Stack Security, Financial, and Architecture Audit of School Backend and Frontend\" --slug \"school-and-frontend-full-audit\" --stage audit --scope ecosystem --actor \"Antigravity\" --status completed --tags \"audit,security,financial-integrity,school-backend,school-frontend\" --prompt \"Create a audit of school and its frontend and analyze what is doing wrong and how to do it wright\""
tags: ["audit", "security", "financial-integrity", "school-backend", "school-frontend"]
---

# PHR-0004: Full-Stack Security, Financial, and Architecture Audit of School Backend and Frontend

## User Prompt

> Create a audit of school and its frontend and analyze what is doing wrong and how to do it wright

---

## Action Summary

Conducted a comprehensive, read-only technical, security, business-rule compliance, financial integrity, and architecture audit of both `Abdullah-Haroon-School` (Express/TypeScript/Mongoose backend) and `abdullah-haroon-school-frontend` (Next.js/React/TypeScript frontend). Verified all critical findings directly against exact source lines and produced a structured audit report artifact (`school_and_frontend_audit.md`) detailing 13 Critical (P0), 23 High (P1), 17 Medium (P2), and 6 Low (P3) issues along with concrete "how to do it right" remediation blueprints and a 4-phase execution roadmap.

---

## Detailed Actions Taken

1. Performed a full read-only audit of all backend source files in `Abdullah-Haroon-School/` (`index.ts`, `db/`, `models/`, `routes/`, `controllers/`, `services/`, `utils/`, `package.json`, `tsconfig.json`, `vercel.json`).
2. Performed a full read-only audit of all frontend source files in `abdullah-haroon-school-frontend/` (`middleware.ts`, `utils/`, `app/`, `components/`, `services/api/`, `controllers/`, `types/`, `next.config.ts`, `package.json`).
3. Directly verified the highest-severity findings in source code:
   - Unauthenticated backend routers + wildcard CORS (`Abdullah-Haroon-School/index.ts`) and direct browser-to-backend calls with hardcoded production fallback URLs.
   - Hardcoded fallback auth secret constant (`DEFAULT_SECRET_CODE` in `utils/auth.ts`), static SHA-256 session token, Open Redirect/`javascript:` XSS in `app/login/page.tsx`, and Stored XSS via `document.write()` in `SalaryManagementTab.tsx`.
   - 10,000x currency parsing bug (`parseNumber("Rs. 1,500") => 0.15` in `Abdullah-Haroon-School/utils/parsers.ts`).
   - Exponential arrears compounding ($2^{n-1}$), broken `reverseFeeCollection` (returns HTTP 400 after mutating DB, leaves `amount_paid` and `FeePayment` orphaned), and non-atomic financial writes without MongoDB transactions.
   - Orphanage rule bypasses (`updateStudentById`, `EditStudentModal.tsx`, `ManualStudentForm.tsx`, `CreateSingleVoucherModal.tsx`) and sequence number burn (`currentSeq++` before `isOrphanage` check).
   - Sequential ID race conditions, lexicographic sort overflow past `#999`, broken `verifyIntegrityCheck` (merging months), and missing `connectDB()` in 5 of 8 controllers.
   - Frontend Excel/CSV parsing & injection bugs, client-side filtering on server-paginated tables, Print All / Export pagination truncation, and 148 compiled backend artifacts tracked in Git.
4. Authored the full report artifact with Mermaid architecture comparison diagrams and a 4-phase remediation plan.
5. Created and indexed this PHR record (`PHR-0004`).

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0004-school-and-frontend-full-audit.prompt.md` | Created | PHR record logging the full-stack school & frontend audit |
| `PHR/INDEX.md` | Modified | Appended `PHR-0004` entry to master chronological index |

*(Note: Full audit report delivered as a user-facing Markdown artifact `school_and_frontend_audit.md`; zero application source files were modified during this read-only audit.)*

---

## Verification & Checks

- **Typecheck / Build**: N/A (read-only audit; no application code modified)
- **Commands / Probes**:
  - Directly verified exact line numbers and code evidence for all P0 findings in both `Abdullah-Haroon-School/` and `abdullah-haroon-school-frontend/`.
  - Confirmed zero secrets, tokens, or PII written into the audit report or PHR record.
- **Production DB Hygiene**: Confirmed 100% read-only static inspection; zero database connections, queries, or mutations executed.

---

## Outcome & Follow-ups

- **Outcome**: Completed — full-stack audit report delivered and indexed as `PHR-0004`.
- **Risks / Notes**: Critical security (unauthenticated backend, hardcoded auth fallback, XSS/open redirect) and financial bugs (exponential arrears, broken payment reversal, `parseNumber` currency bug, `#999` sequence crash) exist in current production code and should be prioritized immediately.
- **Follow-ups**: Await user approval to execute Phase 1 (P0 security & financial integrity fixes), Phase 2 (data/audit/Excel/CSV hardening), Phase 3 (performance/pagination/reliability), and Phase 4 (build hygiene & UX polish).
