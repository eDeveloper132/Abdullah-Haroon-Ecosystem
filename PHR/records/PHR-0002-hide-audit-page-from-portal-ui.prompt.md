---
id: PHR-0002
title: "Hide Audit Page from Frontend Navbar and Portal UI"
stage: implementation
scope: school-frontend
date: 2026-12-08
timestamp: 2026-12-08T13:44:40+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0002-hide-audit-page-from-portal-ui.prompt.md"
files_modified:
  - "abdullah-haroon-school-frontend/components/common/Navbar.tsx"
  - "abdullah-haroon-school-frontend/components/common/Footer.tsx"
  - "abdullah-haroon-school-frontend/app/page.tsx"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "Search abdullah-haroon-school-frontend for audit and /audit references"
  - "git diff abdullah-haroon-school-frontend/"
  - "tsc --noEmit --jsx preserve --target es2022 --module esnext --moduleResolution bundler --skipLibCheck abdullah-haroon-school-frontend/components/common/Navbar.tsx abdullah-haroon-school-frontend/components/common/Footer.tsx abdullah-haroon-school-frontend/app/page.tsx"
  - "git status -s abdullah-haroon-school-frontend/"
  - "node PHR/scripts/create-phr.mjs --title \"Hide Audit Page from Frontend Navbar and Portal UI\" --slug \"hide-audit-page-from-portal-ui\" --stage implementation --scope school-frontend --actor \"Antigravity\" --status completed --tags \"frontend,navbar,dashboard,footer,audit,ui\" --prompt \"remove audit page from frontend navbar and does'nt show in whole portal except the user manually hit it.\""
tags: ["frontend", "navbar", "dashboard", "footer", "audit", "ui"]
---

# PHR-0002: Hide Audit Page from Frontend Navbar and Portal UI

## User Prompt

> remove audit page from frontend navbar and does'nt show in whole portal except the user manually hit it.

---

## Action Summary

Removed all UI links, navigation items, dashboard widgets, and module cards surfacing the `/audit` page across the entire frontend portal (`Navbar.tsx`, `Footer.tsx`, and `app/page.tsx`) while keeping the `app/audit/page.tsx` route, its components, API client, and middleware auth protection completely intact so users can still access `/audit` directly by navigating to its URL manually.

---

## Detailed Actions Taken

1. Audited every file in `abdullah-haroon-school-frontend/` for `audit` and `/audit` references to identify all navigation and dashboard entry points.
2. Updated `abdullah-haroon-school-frontend/components/common/Navbar.tsx`:
   - Removed `isAuditActive` state helper.
   - Removed the desktop navbar `/audit` link (`Audit`).
   - Removed the mobile slide-down menu `/audit` link (`Audit Trail & Activity`).
3. Updated `abdullah-haroon-school-frontend/components/common/Footer.tsx`:
   - Removed the `Audit Trail & Verification` footer link pointing to `/audit`.
4. Updated `abdullah-haroon-school-frontend/app/page.tsx`:
   - Removed `getAuditStatsApi` import, `AuditStatsData` type import, `auditStats` state, and the `/api/audit/stats` fetch from `Promise.all`.
   - Updated the hero banner description to remove the audit trails mention.
   - Removed the hero quick-action `Audit` button linking to `/audit`.
   - Removed the `Audited Events` KPI `StatCard` and adjusted the desktop KPI grid from `lg:grid-cols-6` to `lg:grid-cols-5`.
   - Removed Module 6 (`Audit Trail & Security` card linking to `/audit`) and updated the wing count badge from `7 Integrated Wings` to `6 Integrated Wings`.
5. Kept `abdullah-haroon-school-frontend/app/audit/page.tsx`, `components/audit/*`, `services/api/auditApi.ts`, `types/audit.ts`, and `middleware.ts` untouched so manual navigation to `/audit` remains fully functional and authenticated.
6. Re-ran a full portal search confirming zero remaining `/audit` references outside the audit route/module itself.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `abdullah-haroon-school-frontend/components/common/Navbar.tsx` | Modified | Removed desktop and mobile `/audit` navigation links and `isAuditActive` check |
| `abdullah-haroon-school-frontend/components/common/Footer.tsx` | Modified | Removed `Audit Trail & Verification` link to `/audit` |
| `abdullah-haroon-school-frontend/app/page.tsx` | Modified | Removed Audit quick action button, `Audited Events` KPI card + stats fetch, and `Audit Trail & Security` module card |
| `PHR/records/PHR-0002-hide-audit-page-from-portal-ui.prompt.md` | Created | PHR record documenting this change |
| `PHR/INDEX.md` | Modified | Appended `PHR-0002` entry to master chronological index |

---

## Verification & Checks

- **Typecheck / Build**:
  - Ran global `tsc --noEmit --jsx preserve --skipLibCheck` on all three modified `.tsx` files: zero syntax, JSX, or local type errors (only missing `node_modules` module-resolution errors because dependencies are not installed in `abdullah-haroon-school-frontend/` in this workspace).
  - Full `next build` could not be executed offline without `abdullah-haroon-school-frontend/node_modules`.
- **Commands / Probes**:
  - Verified zero remaining `/audit` links anywhere outside `app/audit`, `components/audit`, `services/api/auditApi.ts`, and `types/audit.ts`.
  - Verified `app/audit/page.tsx` and `middleware.ts` remain untouched for direct URL access.
- **Production DB Hygiene**: Confirmed zero database queries, API mutations, or sample data introduced.

---

## Outcome & Follow-ups

- **Outcome**: Completed — `/audit` is completely hidden across the portal UI and remains directly reachable when manually visited.
- **Risks / Notes**: None. Backend audit logging continues running silently in the background, and authorized users can still visit `/audit` directly via URL.
- **Follow-ups**: Run `npm install && npm run build` inside `abdullah-haroon-school-frontend/` when deploying or running locally.
