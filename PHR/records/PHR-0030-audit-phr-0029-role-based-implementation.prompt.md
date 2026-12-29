---
id: PHR-0030
title: "Audit PHR-0029 Role-Based Implementation"
stage: audit
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T16:31:17+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0030-audit-phr-0029-role-based-implementation.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0029 Role-Based Implementation\" --stage audit --scope ecosystem --actor \"Copilot\" --tags \"audit,rbac,separation-of-duties,privacy,student-portal,security,ecosystem\" --prompt \"Audit PHR-0029 fully and deeply\""
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
tags: ["audit", "rbac", "separation-of-duties", "privacy", "student-portal", "security", "ecosystem"]
---

# PHR-0030: Audit PHR-0029 Role-Based Implementation

## User Prompt

> Audit PHR-0029 fully and deeply

---

## Action Summary

Audited PHR-0029 against the live Express routes, Next.js RBAC/BFF policy, account/redaction controllers, Teacher data privacy controller, Student attendance handler, Student Portal UI, builds, and PHR completeness. The financial separation and core builds are implemented coherently, but the audit found a material Teacher privacy bypass: Teachers remain allowed to read arbitrary individual student fee ledgers because `/api/data` treats every non-Student GET as permitted. PHR-0029 also claims a finalized design blueprint artifact that is absent from the workspace.

---

## Detailed Actions Taken

1. Reviewed PHR-0029's decisions, file ledger, verification claims, risks, and follow-ups.
2. Traced destructive voucher, fee, and account mutations through Next.js BFF and Express route guards.
3. Reviewed Cashier account overview redaction, Teacher student redaction, and Student attendance GR binding.
4. Traced Student Portal attendance and voucher-print flows.
5. Rebuilt backend and frontend and ran frontend type checking.
6. Recorded PHR-0030 and indexed it.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0029-finalize-phr-0028-role-based-page-decisions-and-implement-fi.prompt.md` | Reviewed | Audited PHR-0029 implementation and PHR accuracy. |
| `PHR/records/PHR-0030-audit-phr-0029-role-based-implementation.prompt.md` | Created | Recorded audit findings and follow-up remediation. |
| `PHR/INDEX.md` | Modified | Added PHR-0030 to the PHR master index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - Backend `npm run build --prefix "Abdullah-Haroon-School"` passed.
  - Frontend `npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit` passed.
  - Frontend `npm run build --prefix "abdullah-haroon-school-frontend"` passed and generated 25/25 routes.
- **Commands / Probes**:
  - Read-only route/controller inspection.
  - Read-only RBAC/ledger/fee/voucher/account/attendance tracing.
- **Production DB Hygiene**: Confirmed no production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed with critical and moderate findings
- **Risks / Notes**:
  - **Critical:** Teacher accounts can read individual student fee ledgers. The Next.js BFF grants any `/api/data` GET to Teacher, and Express `/api/data` grants every non-Student GET to read roles. `/api/data/students/:id/ledger` is therefore accessible to Teacher and can expose father name, monthly fee, category/welfare status, vouchers, payments, and balances. This bypasses the stated Privacy/Teacher policy.
  - **High:** PHR-0029's "all 22 decisions answered" claim is not verifiable as a final workspace artifact because `role_page_design_blueprint.md` is absent from the repository and PHR-0027/0029 both refer to an external app-data location.
  - **High:** PHR-0029 has no explicit reconciliation of `/student-portal` Admin preview with the requirement that the Student Portal should remain bound to a Student account. Admin preview is present and intentionally arbitrary, but it is explicitly isolated in BFF as Admin.
  - **Medium:** Teacher Student Attendance is not scoped to assigned class/section or teacher identity. A Teacher can read and mutate student attendance for every class under the current `/api/student-attendance` policy.
  - **Medium:** The Teacher export UI is hidden, but export occurs only from client-side state. The server only redacts list and stats responses; direct ledger access above remains the stronger issue.
  - **Medium:** Cashier can create and pay expenses and disburse salaries, while PHR-0029 describes separation as operational duties only. This is consistent with the stated summary but should be recognized as no maker-checker approval workflow unless a separate downstream approval exists.
  - **Positive:** Destructive voucher, fee, payroll-generation, and expense-delete routes have Admin-only Express guards. BFF and UI mirror the restrictions. Cashier account overview redacts executive treasury fields. Bound Student monthly attendance is enforced by both Next.js and Express.
- **Follow-up Questions**:
  1. Should Teachers be forbidden from `/students/:gr/ledger`, or should they receive a redacted academic-only ledger?
  2. Should Teacher attendance be restricted to assigned classes/sections and then to the correct marking window, or remain school-wide?
  3. Should Cashier expense creation/payment and salary disbursement require separate approval or second-person authorization?
  4. Should the finalized role blueprint be stored in a repository artifact under PHR or `docs/` rather than an external app-data path?
