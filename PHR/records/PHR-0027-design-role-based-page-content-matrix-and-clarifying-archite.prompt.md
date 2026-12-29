---
id: PHR-0027
title: "Design Role-Based Page Content Matrix and Clarifying Architecture Q&A for All Portal Pages"
stage: spec
scope: school-frontend
date: 2026-12-29
timestamp: 2026-12-29T16:10:27+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0027-design-role-based-page-content-matrix-and-clarifying-archite.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "node PHR/scripts/create-phr.mjs --title \"Design Role-Based Page Content Matrix and Clarifying Architecture Q&A for All Portal Pages\" --stage spec --scope school-frontend --actor \"Antigravity\" --tags \"spec,rbac,ux-design,roles,qa,separation-of-duties\" --prompt \"Design every page according to roles, make questions that what role should see this page content, and why ??? create more questions also with answers to clarity.\""
tags: ["spec", "rbac", "ux-design", "roles", "qa", "separation-of-duties"]
---

# PHR-0027: Design Role-Based Page Content Matrix and Clarifying Architecture Q&A for All Portal Pages

## User Prompt

> Design every page according to roles, make questions that what role should see this page content, and why ??? create more questions also with answers to clarity.

---

## Action Summary

Authored a comprehensive Role-Based Page Design Blueprint & Clarifying Q&A artifact (`role_page_design_blueprint.md`) covering all 12 functional route groups (`/login`, `/`, `/students`, `/students/upload`, `/fees` & `/fees/upload`, `/vouchers`, `/teachers`, `/attendance`, `/accounts`, `/student-portal`, `/admin/users`, and `/audit`) across all 5 roles (`admin`, `cashier`, `teacher`, `student`, and legacy `staff`). Documented exact per-role visibility, "What role should see this page content, and why?" Q&As for every page, 12 deep cross-cutting clarifying Q&As, and prioritized UX/security refinement proposals (financial separation of duties, teacher student-dignity column hiding, and student/teacher self-service features).

---

## Detailed Actions Taken

1. Inspected live page compositions across `app/page.tsx`, `app/accounts/page.tsx`, `app/vouchers/page.tsx`, `app/students/page.tsx`, `app/attendance/page.tsx`, `app/student-portal/page.tsx`, and `app/admin/users/page.tsx`.
2. Designed a complete per-page role visibility matrix and Mermaid role-routing diagram in the user-facing artifact `role_page_design_blueprint.md`.
3. Authored explicit "What role should see this page content, and why?" Q&As for every single page, plus 12 cross-cutting clarifying Q&As covering real-time revocation, 3-layer GR isolation, left-student lifecycle, orphanage privacy/dignity, cashier financial separation of duties, mobile drawer/pagination UX, and future parent/teacher self-service options.
4. Recorded and indexed `PHR-0027`.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0027-design-role-based-page-content-matrix-and-clarifying-archite.prompt.md` | Created | Recorded role-based page design specification and Q&A blueprint |
| `PHR/INDEX.md` | Modified | Indexed `PHR-0027` |

*(User-facing design artifact saved at `<appDataDir>/brain/<conversation-id>/role_page_design_blueprint.md`.)*

---

## Verification & Checks

- **Typecheck / Build**: N/A (specification/design turn — zero source code files modified).
- **Commands / Probes**: Read-only page inspections only.
- **Production DB Hygiene**: Confirmed zero database connections, mutations, or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: None.
- **Follow-ups**: Pending user confirmation on implementing Priority 1 (Cashier separation-of-duties restrictions on `/vouchers`, `/fees`, `/accounts`), Priority 2 (hiding `Monthly Fee` and `Orphanage (Exempt)` columns from Teachers on `/students`), and Priority 3 (Student attendance & voucher print on `/student-portal`).
