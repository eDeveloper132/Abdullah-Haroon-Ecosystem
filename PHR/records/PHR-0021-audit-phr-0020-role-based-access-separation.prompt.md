---
id: PHR-0021
title: "Audit PHR-0020 Role-Based Access Separation"
stage: audit
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T15:10:34+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0021-audit-phr-0020-role-based-access-separation.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0020 Role-Based Access Separation\" --stage audit --scope ecosystem --actor \"Copilot\" --tags \"audit,rbac,roles,security,access-control,ecosystem\" --prompt \"Audit it fully and deeply and make questions also\""
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only"
tags: ["audit", "rbac", "roles", "security", "access-control", "ecosystem"]
---

# PHR-0021: Audit PHR-0020 Role-Based Access Separation

## User Prompt

> Audit it fully and deeply and make questions also

---

## Action Summary

Performed a full audit of PHR-0020 across frontend navigation, Next.js middleware and BFF proxies, Express backend guards, account-role management, student ledgers, live role-account state, builds, and PHR accuracy. The role matrix and UI builds are implemented consistently, but the audit found critical gaps in session invalidation and role/activation revalidation, student-to-account ledger isolation, fail-open missing backend role headers, and protection against removing the final administrator.

---

## Detailed Actions Taken

1. Reviewed PHR-0020 frontmatter, summary, file list, verification claims, and follow-ups.
2. Inspected the centralized RBAC policy, Edge middleware, login redirect logic, AuthProvider, Navbar/Footer, student and attendance scoping, and all admin user-management BFF routes.
3. Traced Express API authentication and role guards for `/api/data`, `/api/fee`, `/api/vouchers`, `/api/audit`, `/api/teachers`, `/api/attendance`, `/api/student-attendance`, `/api/accounts`, and `/api/auth`.
4. Rebuilt backend TypeScript, frontend TypeScript, and the Next.js production build.
5. Ran the retained provisioning utility in read-only mode and checked the live account roles and flags.
6. Recorded PHR-0021 and indexed it.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0020-implement-role-based-access-separation-and-role-aware-naviga.prompt.md` | Reviewed | Audited PHR-0020 implementation claims and security boundaries. |
| `PHR/records/PHR-0021-audit-phr-0020-role-based-access-separation.prompt.md` | Created | Recorded full deep findings and follow-up questions. |
| `PHR/INDEX.md` | Modified | Added PHR-0021 to the PHR master index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - Backend `npm run build --prefix "Abdullah-Haroon-School"` passed.
  - Frontend `npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit` passed.
  - Frontend `npm run build --prefix "abdullah-haroon-school-frontend"` passed and generated 25/25 routes.
- **Commands / Probes**:
  - Read-only provisioning verification found the bootstrap lock and 4 expected accounts with `active=true` and `email_verified=true`.
- **Production DB Hygiene**: Confirmed no production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed with critical and high-priority findings
- **Risks / Notes**:
  - **Critical:** Role and activation changes do not invalidate existing signed sessions. Sessions remain valid for 7 days, and middleware `/api/auth/check` plus backend data guards trust the signed session/header role instead of re-reading `active` and `role` from MongoDB. A demoted or deactivated account can retain old API/page privileges until the session expires or they sign out.
  - **Critical:** Student ledger lookup is not bound to a student account. `school_users` has no `gr_number` or student identity field, and the Student Portal accepts any GR number. Because the backend permits a `student` role to call the ledger route, one student account can manually look up another student's father name, vouchers, receipt history, balances, and status.
  - **High:** Missing `X-Operator-Role` defaults to `admin` in `requireApiAuth()`. Unrecognized non-empty roles are rejected, but a request carrying the valid shared backend secret with no role header receives administrator privileges. The role design should fail closed on missing internal role context.
  - **High:** The admin user-management endpoints use the signed session role at the BFF and the database actor check at the backend. A stale session can therefore remain privileged through a mismatch between cookie state and current database state until it reaches a backend route that performs the database actor check.
  - **Medium:** The role-update and activation handler can demote/deactivate every other administrator. It blocks changes to the user's own account but does not enforce that at least one active, verified administrator remains. This could create an operational lockout.
  - **Medium:** PHR-0020 claims "Existing pre-verified role accounts work immediately"; live read-only verification confirms the four demo accounts exist and have expected roles/flags, but this audit did not test passwords or login sessions.
  - **Medium:** PHR-0020 hides `/audit` from navigation but grants direct admin access consistently in middleware and backend. This matches PHR-0002's stated intent.
  - **Low:** PHR-0020's frontmatter omits several emitted backend compiled artifacts and changed frontend build artifacts. PHR-0020 is detailed in the body, but frontmatter is incomplete for strict PHR accuracy.
  - **Positive:** The 25/25 frontend route build, backend TypeScript build, page RBAC matrix, API proxy matrix, Navbar/Footer role filtering, teacher attendance scoping, and cashier/teacher read-only student UI scoping are implemented coherently.
- **Follow-up Questions**:
  1. Should each `student` account be bound to exactly one `gr_number`, with ledger lookup restricted server-side and the GR field prefilled rather than entered manually?
  2. Should session authorization re-read `active`, `email_verified`, and `role` from MongoDB on every authenticated `/api/auth/check`, middleware request, or BFF proxy call, or should role changes be handled by a short session TTL plus explicit logout/re-login?
  3. Should missing internal `X-Operator-Role` headers be rejected as `403`, rather than defaulting to `admin`?
  4. Should the system reserve at least one active, verified administrator and prevent role/activation changes that would leave no administrator accounts?
  5. Should legacy `staff` remain a general admissions/attendance role, or be migrated to narrower `admin`, `teacher`, `cashier`, or `student` roles?
- **User Decisions**:
  - Student accounts should be bound to exactly one `gr_number`.
  - Existing sessions should revalidate `active`, `email_verified`, and `role` from MongoDB on authenticated requests.
  - Missing `X-Operator-Role` headers should be rejected rather than defaulting to `admin`.
  - The system should protect the final active administrator.
  - Legacy `staff` should remain the general admissions/attendance role for now.
