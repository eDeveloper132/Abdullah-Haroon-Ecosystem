---
id: PHR-0010
title: "Remove Technical Jargon MongoDB and Dar-ul-Kafala References from Software UI and APIs"
stage: implementation
scope: ecosystem
date: 2026-12-09
timestamp: 2026-12-09T14:58:05+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0010-remove-technical-jargon-mongodb-and-dar-ul-kafala-references.prompt.md"
files_modified:
  - "PHR/INDEX.md"
  - "abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts"
  - "abdullah-haroon-school-frontend/app/login/page.tsx"
  - "abdullah-haroon-school-frontend/app/page.tsx"
  - "abdullah-haroon-school-frontend/app/students/upload/page.tsx"
  - "abdullah-haroon-school-frontend/app/vouchers/page.tsx"
  - "abdullah-haroon-school-frontend/components/accounts/FinancialLedgerTab.tsx"
  - "abdullah-haroon-school-frontend/components/common/Footer.tsx"
  - "abdullah-haroon-school-frontend/components/common/Navbar.tsx"
  - "abdullah-haroon-school-frontend/components/fee-upload/FeeActionButtons.tsx"
  - "abdullah-haroon-school-frontend/components/fee-upload/FeeDatabaseView.tsx"
  - "abdullah-haroon-school-frontend/components/student-upload/ManualStudentForm.tsx"
  - "abdullah-haroon-school-frontend/components/student-upload/StudentActionButtons.tsx"
  - "abdullah-haroon-school-frontend/components/student-upload/StudentDatabaseView.tsx"
  - "abdullah-haroon-school-frontend/components/students/EditStudentModal.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/ReceiptSlipModal.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/VoucherStatsCards.tsx"
  - "abdullah-haroon-school-frontend/services/api/feeApi.ts"
  - "abdullah-haroon-school-frontend/services/api/studentApi.ts"
  - "Abdullah-Haroon-School/services/fee.service.ts"
  - "Abdullah-Haroon-School/services/student.service.ts"
files_deleted: []
commands_run:
  - "Get-ChildItem -Path \"abdullah-haroon-school-frontend\" -Recurse -File -Include *.ts,*.tsx | Where-Object { $_.FullName -notmatch '\\\\(node_modules|\\.next|\\.vercel)\\\\' } | Select-String -Pattern \"mongo|atlas|kafala|kifala|sample data|zero-sample|sha-256|cryptographic|tamper|mojood|chhorr|pehle|backend|database|schema|mongoose|vercel|next\\.js|section \\d|rule \\d\" -CaseSensitive:$false"
  - "Get-ChildItem -Path \"Abdullah-Haroon-School/services\",\"Abdullah-Haroon-School/controllers\" -Recurse -File -Filter \"*.ts\" | Where-Object { $_.Name -notlike \"*.d.ts\" } | Select-String -Pattern \"pehle|mojood|chhorr|ho gaya|kar diya|skip kar|agla|MongoDB|Dar-ul-Kafala|Darul\" -CaseSensitive:$false"
  - "Get-ChildItem -Path \"abdullah-haroon-school-frontend\" -Recurse -File -Include *.tsx | Where-Object { $_.FullName -notmatch '\\\\(node_modules|\\.next|\\.vercel)\\\\' } | Select-String -Pattern \"Mongo|Atlas|Kafala|Kifala|Zero-Sample|Zero Sample|SHA-256|Cryptographic|Section 5 View 3|Ashiana|3-in-1\" -CaseSensitive:$false"
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node PHR/scripts/create-phr.mjs --title \"Remove Technical Jargon MongoDB and Dar-ul-Kafala References from Software UI and APIs\" --stage implementation --scope ecosystem --actor \"Antigravity\" --tags \"ui-copy,cleanup,branding,professionalism\" --prompt \"...\""
tags: ["ui-copy", "cleanup", "branding", "professionalism"]
---

# PHR-0010: Remove Technical Jargon MongoDB and Dar-ul-Kafala References from Software UI and APIs

## User Prompt

> Remove the texts like mongodb, or any unprofessional texts from the software, and also remove darul kifala word.

---

## Action Summary

Audited all frontend UI views, API proxy error responses, and backend user-facing API messages for technical jargon (`MongoDB`, `MongoDB Atlas`, `SHA-256`, `Zero Sample Data`, `Cryptographic Health`, `Section 5 View 3`, `3-in-1`, `Engine`, `Database`), `Dar-ul-Kafala` / `Ashiana` labels, and informal Roman Urdu status responses. Replaced all user-facing occurrences across 18 frontend files and 2 backend service files with clean, consistent, professional school administration copy while keeping internal Excel/model import compatibility intact. Verified zero remaining visible UI jargon via sweep, passed frontend TypeScript checks, and passed the Next.js production build.

---

## Detailed Actions Taken

1. Removed all `MongoDB` / `MongoDB Atlas` / `Zero Sample Data` / `SHA-256` / `Cryptographic` developer copy from `Footer.tsx`, `app/login/page.tsx`, `app/page.tsx`, `app/students/upload/page.tsx`, `ManualStudentForm.tsx`, `FeeDatabaseView.tsx`, `StudentDatabaseView.tsx`, `StudentActionButtons.tsx`, and `FeeActionButtons.tsx`.
2. Removed all user-facing `Dar-ul-Kafala` (and `Ashiana`) references from `Footer.tsx`, `app/page.tsx`, `FinancialLedgerTab.tsx`, `VoucherStatsCards.tsx`, `StudentDatabaseView.tsx`, and `EditStudentModal.tsx`, standardizing on clean **Orphanage** / **Orphanage (Fee Exempt)** and **Donations & Grants** terminology.
3. Removed exposed internal specification labels and informal labels: replaced `Section 5 View 3` badge in `app/vouchers/page.tsx` with `Student Ledger`, replaced `3-in-1` mobile drawer tags in `Navbar.tsx` with `Import`, and replaced `Student Master & Fee Management Engine • Official Fee Receipt` in `ReceiptSlipModal.tsx` with `Official Tuition Fee Receipt`.
4. Cleaned user-facing error messages in `app/api/proxy/[...path]/route.ts`, `services/api/feeApi.ts`, and `services/api/studentApi.ts` so internal environment variable names (`BACKEND_URL`, `BACKEND_API_SECRET`) and backend/JSON technical phrases are never shown to end users.
5. Replaced informal Roman Urdu API messages (`pehle se database mein mojood hai`, `Is record ko chhorr kar agla pick kar liya gaya`, `successfully save ho gaya`) in `Abdullah-Haroon-School/services/student.service.ts` and `fee.service.ts` with professional English messages.
6. Preserved internal string-matching aliases in `excelParser.ts` and backend model/service normalization logic so historical Excel files or legacy data continue working without breaking fee exemption enforcement.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `abdullah-haroon-school-frontend/components/common/Footer.tsx` | Modified | Replaced `MongoDB Atlas Connected`, `Zero Sample Data Enforced`, `Orphanage (Dar-ul-Kafala)`, and `Tamper-proof Sequential VCH / REC Audit` with clean school copy. |
| `abdullah-haroon-school-frontend/components/common/Navbar.tsx` | Modified | Replaced `3-in-1` sub-labels in mobile drawer with `Import`. |
| `abdullah-haroon-school-frontend/app/login/page.tsx` | Modified | Replaced `SHA-256 Protected` and `Zero-Sample Production Data` with `Authorized Access Only` and `Official School Portal`. |
| `abdullah-haroon-school-frontend/app/page.tsx` | Modified | Removed `Dar-ul-Kafala` and `Cryptographic Health` / `Tamper-proof` jargon from dashboard hero, module card, and financial summary banner. |
| `abdullah-haroon-school-frontend/app/students/upload/page.tsx` | Modified | Replaced `"Sending to MongoDB..."` and `"Saved in database"` with `"Saving student record..."` and `"Student record saved"`. |
| `abdullah-haroon-school-frontend/components/student-upload/ManualStudentForm.tsx` | Modified | Replaced `"MongoDB database"` with `"school registry"`. |
| `abdullah-haroon-school-frontend/components/student-upload/StudentDatabaseView.tsx` | Modified | Renamed heading to `Student Admissions Registry` and standardized `Orphanage (Fee Exempt)` labels. |
| `abdullah-haroon-school-frontend/components/student-upload/StudentActionButtons.tsx` | Modified | Replaced `"Upload to Database (One by One)"` with `"Upload Student Records"`. |
| `abdullah-haroon-school-frontend/components/students/EditStudentModal.tsx` | Modified | Standardized option label to `Orphanage (100% Fee Exempt)`. |
| `abdullah-haroon-school-frontend/components/fee-upload/FeeDatabaseView.tsx` | Modified | Replaced `Configured Fee Structures (MongoDB)` and empty-state database wording. |
| `abdullah-haroon-school-frontend/components/fee-upload/FeeActionButtons.tsx` | Modified | Replaced `"Upload to Database (One by One)"` with `"Upload Fee Structures"`. |
| `abdullah-haroon-school-frontend/app/vouchers/page.tsx` | Modified | Replaced exposed internal spec badge `Section 5 View 3` with `Student Ledger`. |
| `abdullah-haroon-school-frontend/components/vouchers/VoucherStatsCards.tsx` | Modified | Replaced `Exempt (Dar-ul-Kafala)` with `Exempt (Orphanage)`. |
| `abdullah-haroon-school-frontend/components/vouchers/ReceiptSlipModal.tsx` | Modified | Replaced `Student Master & Fee Management Engine • Official Fee Receipt` with `Official Tuition Fee Receipt`. |
| `abdullah-haroon-school-frontend/components/accounts/FinancialLedgerTab.tsx` | Modified | Replaced `Donations / Dar-ul-Kafala Grants` with `Donations & Grants`. |
| `abdullah-haroon-school-frontend/app/api/proxy/[...path]/route.ts` | Modified | Replaced technical/env-var error responses with user-safe service error messages. |
| `abdullah-haroon-school-frontend/services/api/feeApi.ts` | Modified | Replaced `"Network error. Please check backend connection."` with professional connectivity message. |
| `abdullah-haroon-school-frontend/services/api/studentApi.ts` | Modified | Replaced `"Network error. Please check backend connection."` with professional connectivity message. |
| `Abdullah-Haroon-School/services/student.service.ts` | Modified | Replaced Roman Urdu duplicate/save API messages with clean English messages. |
| `Abdullah-Haroon-School/services/fee.service.ts` | Modified | Replaced Roman Urdu duplicate/save API messages with clean English messages. |
| `PHR/records/PHR-0010-remove-technical-jargon-mongodb-and-dar-ul-kafala-references.prompt.md` | Created | Recorded this engineering action per PHR governance policy. |
| `PHR/INDEX.md` | Modified | Appended PHR-0010 entry to the master PHR index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - `npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit` — passed with exit code `0` (0 errors).
  - `npm run build --prefix "abdullah-haroon-school-frontend"` — passed with exit code `0`; compiled cleanly and generated all 19/19 static pages.
  - `npm run build --prefix "Abdullah-Haroon-School"` — 0 errors in modified files (`services/student.service.ts`, `services/fee.service.ts`); 3 pre-existing Mongoose type errors noted in untouched `models/counter.model.ts`.
- **Commands / Probes**:
  - Frontend `.tsx` sweep for `Mongo|Atlas|Kafala|Kifala|Zero-Sample|Zero Sample|SHA-256|Cryptographic|Section 5 View 3|Ashiana|3-in-1` returned 0 visible UI text occurrences (only 2 internal JSX comments).
- **Production DB Hygiene**: Confirmed zero production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: Pre-existing TypeScript overload errors exist in untouched `Abdullah-Haroon-School/models/counter.model.ts` lines 73, 89, and 109 (outside the scope of this copy cleanup); modified backend service files compiled cleanly with zero errors.
- **Follow-ups**: Address the pre-existing Mongoose `FilterQuery` typing in `Abdullah-Haroon-School/models/counter.model.ts` before the next backend production deploy.
