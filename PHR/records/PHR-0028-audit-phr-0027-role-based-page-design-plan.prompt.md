---
id: PHR-0028
title: "Audit PHR-0027 Role-Based Page Design Plan"
stage: audit
scope: school-frontend
date: 2026-12-29
timestamp: 2026-12-29T16:14:37+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0028-audit-phr-0027-role-based-page-design-plan.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0027 Role-Based Page Design Plan\" --stage audit --scope school-frontend --actor \"Copilot\" --tags \"audit,spec,rbac,ux-design,security,architecture,questions\" --prompt \"audit this plan and create critical, architectural, security, and implementation questions.\""
tags: ["audit", "spec", "rbac", "ux-design", "security", "architecture", "questions"]
---

# PHR-0028: Audit PHR-0027 Role-Based Page Design Plan

## User Prompt

> audit this plan and create critical, architectural, security, and implementation questions.

---

## Action Summary

Audited PHR-0027's role-page specification against the live frontend RBAC matrix and Express API guards. The plan covers the route groups and UX roles comprehensively, but it lacks final approval decisions for separation of duties, financial mutation boundaries, teacher privacy, student self-service scope, staff migration, cash handling, and mobile/export behavior. Produced prioritized critical, architectural, security, and implementation questions for implementation readiness.

---

## Detailed Actions Taken

1. Reviewed PHR-0027, including its per-page matrix, role-routing goals, Priority 1-3 proposals, and claimed follow-ups.
2. Compared the specification to the live centralized RBAC matrix, Next.js middleware, BFF proxy, and Express role guards.
3. Identified missing role/content decisions and security/architecture questions that could cause unsafe implementation assumptions.
4. Recorded PHR-0028 and indexed it.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0027-design-role-based-page-content-matrix-and-clarifying-archite.prompt.md` | Reviewed | Audited the role-page design specification and unresolved decisions. |
| `PHR/records/PHR-0028-audit-phr-0027-role-based-page-design-plan.prompt.md` | Created | Recorded audit findings and prioritized clarification questions. |
| `PHR/INDEX.md` | Modified | Added PHR-0028 to the PHR master index. |

---

## Verification & Checks

- **Typecheck / Build**: N/A (plan audit only; no source code modified).
- **Commands / Probes**: Read-only view and search of PHR-0027 and the live RBAC/middleware/API implementation.
- **Production DB Hygiene**: Confirmed no production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed with clarification requirements
- **Risks / Notes**:
  - PHR-0027 is a strong design inventory, but implementation must not proceed until financial, student-privacy, staff, and self-service boundaries are approved.
  - Role hiding in navigation is not a security boundary; every proposed change must be enforced in middleware, BFF, and Express.
  - Proposed student features must remain bound to the live `gr_number` and cannot expose arbitrary student ledgers or cross-account records.
- **Critical Questions**:
  1. Is `/accounts` full financial control for both Admin and Cashier, or should Cashier be able only to view/collect while a maker-checker approval workflow restricts payroll, expenses, reversals, or deletions?
  2. Should a Cashier be allowed to create, edit, reverse, and delete vouchers and receipts, or should these become role-separated approvals?
  3. Should `/fees` allow Cashier to change fee structures, or be read-only for Cashiers and mutable only by Admin?
  4. Should every Student account require exactly one bound active GR Number, and should `Left` student accounts be bound or remain unavailable?
  5. Can legacy `staff` continue to mutate Student admissions and attendance, or should staff be assigned/replaced by a narrower role?
- **Architectural Questions**:
  1. Should the RBAC matrix remain centralized in `utils/rbac.ts`, or should route permissions and API permissions move to versioned policy/configuration data?
  2. Should protected data be filtered server-side for a student's own GR, teacher class/section, or cashier ledger scope, rather than relying mainly on page-level filtering?
  3. Should Admin-only preview of `/student-portal` remain available, or should only `student` users be allowed to use it?
  4. Should `/audit` remain hidden from Navbar as PHR-0002 specified while remaining directly accessible only to Admin?
  5. Should role changes immediately rotate or revoke existing signed sessions, and should database revalidation remain on every request?
- **Security & Privacy Questions**:
  1. Which student fields are sensitive for Teachers: Monthly Fee, Orphanage status, fee exemption, father name, address, left date, family/financial category, or attendance remarks?
  2. Should Teachers see only assigned class/section rosters, or all school roster records for read-only purposes?
  3. Should Cashiers see family/identity details unrelated to billing, or a minimum billing-safe student subset?
  4. Must Excel export be disabled for Teachers and students, restricted for Cashiers, or include separate role-specific columns and masking?
  5. Should Student ledger printing expose vouchers, payments, father name, and private notes, or only an approved fee statement subset?
  6. Are audit logs themselves required to record user page views, exports, ledger lookups, and failed authorization attempts?
- **Implementation Questions**:
  1. Should `/vouchers` be split into Collection, Issue, Reverse/Cancel, and Receipts subviews with separate role/permission definitions?
  2. Should `/accounts` include expenses, dues, salaries, and payroll as one page or separate permissioned pages?
  3. Should Student attendance and voucher print be added to `/student-portal`, or left as future features until parent/guardian access is defined?
  4. Should teacher attendance remain restricted to Student Attendance, or can an assigned teacher later manage only their own faculty attendance record?
  5. Should mobile and desktop use the same server-enforced permission matrix, and should export controls be hidden and also blocked at API level?
  6. Which pages need a dedicated empty/loading/error/permission-denied state, and should unauthorized users redirect to role home or receive a 403 page?
- **Follow-ups**: Obtain explicit answers for Priority 1 financial separation, Priority 2 teacher/student field privacy, and Priority 3 student portal scope before source code changes; then implement server-side guards first, UI second.
