---
id: PHR-0007
title: "Rebrand School Frontend UI to Lady Nusrat Haroon School"
stage: implementation
scope: school-frontend
date: 2026-12-09
timestamp: 2026-12-09T13:10:05+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0007-rebrand-school-frontend-ui-to-lady-nusrat-haroon-school.prompt.md"
files_modified:
  - "PHR/INDEX.md"
  - "abdullah-haroon-school-frontend/app/api/auth/login/route.ts"
  - "abdullah-haroon-school-frontend/app/audit/page.tsx"
  - "abdullah-haroon-school-frontend/app/login/page.tsx"
  - "abdullah-haroon-school-frontend/app/teachers/page.tsx"
  - "abdullah-haroon-school-frontend/components/accounts/FinancialLedgerTab.tsx"
  - "abdullah-haroon-school-frontend/components/accounts/SalaryManagementTab.tsx"
  - "abdullah-haroon-school-frontend/components/common/Footer.tsx"
  - "abdullah-haroon-school-frontend/components/common/Navbar.tsx"
  - "abdullah-haroon-school-frontend/components/teachers/TeacherModal.tsx"
  - "abdullah-haroon-school-frontend/components/teachers/TeacherStatsCards.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/ReceiptSlipModal.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/Voucher3PartStrip.tsx"
  - "abdullah-haroon-school-frontend/types/audit.ts"
files_deleted: []
commands_run:
  - "Get-ChildItem -Path \"abdullah-haroon-school-frontend\" -Recurse -File -Include *.ts,*.tsx,*.js,*.jsx,*.css,*.html,*.json | Where-Object { $_.FullName -notmatch '\\\\(node_modules|\\.next|\\.vercel)\\\\' } | Select-String -Pattern \"Abdullah|Haroon\" -CaseSensitive:$false"
  - "Get-ChildItem -Path \"abdullah-haroon-school-frontend\" -Recurse -File -Include *.ts,*.tsx | Where-Object { $_.FullName -notmatch '\\\\(node_modules|\\.next|\\.vercel)\\\\' } | Select-String -Pattern \"\\bAH\\b\" -CaseSensitive"
  - "Get-ChildItem -Path \"abdullah-haroon-school-frontend\" -Recurse -File -Include *.ts,*.tsx | Where-Object { $_.FullName -notmatch '\\\\(node_modules|\\.next|\\.vercel)\\\\' } | Select-String -Pattern \"Abdullah|Haji|\\bAH\\b\" -CaseSensitive:$false"
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node PHR/scripts/create-phr.mjs --title \"Rebrand School Frontend UI to Lady Nusrat Haroon School\" --stage implementation --scope school-frontend --actor \"Antigravity\" --tags \"branding,ui,school-frontend\" --prompt \"...\""
tags: ["branding", "ui", "school-frontend"]
---

# PHR-0007: Rebrand School Frontend UI to Lady Nusrat Haroon School

## User Prompt

> Change abdullah haroon school into lady nusrat haroon school, don't change folder names just change on frontend to show lady nusrat haroon everywhere.

---

## Action Summary

Audited all source files in `abdullah-haroon-school-frontend` for remaining `Abdullah Haroon School`, `Haji Abdullah Haroon`, and `AH` monogram references while preserving all folder names and internal environment/auth configurations. Updated all 13 remaining frontend files (navigation, footer, login screen and auth welcome message, printable fee vouchers, fee receipts, salary slips, financial statements, teacher UI/exports, audit print/exports, and type comments) to display **Lady Nusrat Haroon School** and **LNH** initials consistently across the application. Verified zero remaining frontend UI branding references, passed TypeScript type checking, and passed a full Next.js production build.

---

## Detailed Actions Taken

1. Scanned `abdullah-haroon-school-frontend` source files (excluding `node_modules`, `.next`, and `.vercel`) for `Abdullah`, `Haroon`, `Haji`, and `AH` brand references. Confirmed `app/layout.tsx` and `app/page.tsx` already displayed **Lady Nusrat Haroon School** prior to this task.
2. Updated shared chrome components (`Navbar.tsx` and `Footer.tsx`) to display **Lady Nusrat Haroon School** / **Lady Nusrat Haroon School Ecosystem** and updated crest badges from `AH` to `LNH`.
3. Updated the login page (`app/login/page.tsx`) crest (`LNH`) and school heading, and updated the server login success message (`app/api/auth/login/route.ts`).
4. Updated all printable documents and exports across billing, accounts, faculty, and audit modules:
   - 3-part fee voucher strips (`Voucher3PartStrip.tsx`: `LNH` badge + `Lady Nusrat Haroon School`)
   - Official fee receipts (`ReceiptSlipModal.tsx`)
   - Printable payslips (`SalaryManagementTab.tsx`)
   - Financial statement CSV header and print header (`FinancialLedgerTab.tsx`)
   - Teacher registry modal (`TeacherModal.tsx`), banner badge (`TeacherStatsCards.tsx`), and CSV export filename (`app/teachers/page.tsx`)
   - Audit log print header and CSV export filename (`app/audit/page.tsx`) and JSDoc header (`types/audit.ts`)
5. Kept all directory/folder names (`abdullah-haroon-school-frontend`, `Abdullah-Haroon-School`), authentication cookie names, and backend URLs untouched as requested.
6. Re-ran a case-insensitive source sweep confirming zero remaining `Abdullah`, `Haji`, or standalone `AH` UI references in `.ts`/`.tsx` files, followed by `tsc --noEmit` and `next build`.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `abdullah-haroon-school-frontend/components/common/Navbar.tsx` | Modified | Replaced `Abdullah Haroon School` and `AH` crest with `Lady Nusrat Haroon School` and `LNH` on both login and authenticated headers. |
| `abdullah-haroon-school-frontend/components/common/Footer.tsx` | Modified | Replaced `Haji Abdullah Haroon School` / `Ecosystem` and `AH` crest with `Lady Nusrat Haroon School` / `Ecosystem` and `LNH`. |
| `abdullah-haroon-school-frontend/app/login/page.tsx` | Modified | Replaced `AH` crest and `Haji Abdullah Haroon School` title with `LNH` and `Lady Nusrat Haroon School`. |
| `abdullah-haroon-school-frontend/app/api/auth/login/route.ts` | Modified | Updated login welcome message to `Lady Nusrat Haroon School Ecosystem`. |
| `abdullah-haroon-school-frontend/components/vouchers/Voucher3PartStrip.tsx` | Modified | Updated 3-part voucher header badge from `AH` to `LNH` and title to `Lady Nusrat Haroon School`. |
| `abdullah-haroon-school-frontend/components/vouchers/ReceiptSlipModal.tsx` | Modified | Updated printable fee receipt school heading to `Lady Nusrat Haroon School`. |
| `abdullah-haroon-school-frontend/components/accounts/FinancialLedgerTab.tsx` | Modified | Updated financial statement CSV header and printable header to `Lady Nusrat Haroon School Ecosystem`. |
| `abdullah-haroon-school-frontend/components/accounts/SalaryManagementTab.tsx` | Modified | Updated printable faculty salary slip school name to `Lady Nusrat Haroon School Ecosystem`. |
| `abdullah-haroon-school-frontend/components/teachers/TeacherModal.tsx` | Modified | Updated modal subtitle to `Lady Nusrat Haroon School Ecosystem`. |
| `abdullah-haroon-school-frontend/components/teachers/TeacherStatsCards.tsx` | Modified | Updated faculty banner badge from `Haji Abdullah Haroon Trust` to `Lady Nusrat Haroon School`. |
| `abdullah-haroon-school-frontend/app/teachers/page.tsx` | Modified | Updated exported teachers CSV filename prefix to `Lady_Nusrat_Haroon_School_Teachers_`. |
| `abdullah-haroon-school-frontend/app/audit/page.tsx` | Modified | Updated audit print header and exported CSV filename prefix to `Lady Nusrat Haroon School`. |
| `abdullah-haroon-school-frontend/types/audit.ts` | Modified | Updated file header comment to reference `Lady Nusrat Haroon School Ecosystem`. |
| `PHR/records/PHR-0007-rebrand-school-frontend-ui-to-lady-nusrat-haroon-school.prompt.md` | Created | Recorded this engineering action per PHR governance policy. |
| `PHR/INDEX.md` | Modified | Appended PHR-0007 entry to the master PHR index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - `npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit` — passed with exit code `0` (0 errors).
  - `npm run build --prefix "abdullah-haroon-school-frontend"` — passed with exit code `0`; compiled cleanly and generated all 19 static pages/routes.
- **Commands / Probes**:
  - Case-insensitive search across all `.ts`/`.tsx` files in `abdullah-haroon-school-frontend` for `Abdullah|Haji|\bAH\b` returned `0` matches.
- **Production DB Hygiene**: Confirmed zero production database connections, mutations, or sample records were touched.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: No folder names were changed (`abdullah-haroon-school-frontend` remains intact). `abdullah-haroon-school-frontend/app/layout.tsx` and `abdullah-haroon-school-frontend/app/page.tsx` already contained `Lady Nusrat Haroon School` prior to this task and were verified intact. Note that `next build` also refreshed `abdullah-haroon-school-frontend/next-env.d.ts` automatically.
- **Follow-ups**: Review and commit/push the updated frontend branding changes when ready to deploy.
