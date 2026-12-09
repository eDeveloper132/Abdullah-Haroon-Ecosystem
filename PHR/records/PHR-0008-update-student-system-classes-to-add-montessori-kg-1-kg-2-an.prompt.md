---
id: PHR-0008
title: "Update Student System Classes to Add Montessori KG-1 KG-2 and Remove Prep"
stage: implementation
scope: school-frontend
date: 2026-12-09
timestamp: 2026-12-09T14:37:54+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "abdullah-haroon-school-frontend/utils/classes.ts"
  - "PHR/records/PHR-0008-update-student-system-classes-to-add-montessori-kg-1-kg-2-an.prompt.md"
files_modified:
  - "PHR/INDEX.md"
  - "abdullah-haroon-school-frontend/app/students/page.tsx"
  - "abdullah-haroon-school-frontend/app/vouchers/page.tsx"
  - "abdullah-haroon-school-frontend/components/attendance/StudentAttendanceStatsCards.tsx"
  - "abdullah-haroon-school-frontend/components/attendance/StudentMonthlyAttendanceModal.tsx"
  - "abdullah-haroon-school-frontend/components/fee-upload/ManualFeeForm.tsx"
  - "abdullah-haroon-school-frontend/components/student-upload/ManualStudentForm.tsx"
  - "abdullah-haroon-school-frontend/components/student-upload/StudentDatabaseView.tsx"
  - "abdullah-haroon-school-frontend/components/students/EditStudentModal.tsx"
  - "abdullah-haroon-school-frontend/utils/excelParser.ts"
files_deleted: []
commands_run:
  - "Get-ChildItem -Path \"abdullah-haroon-school-frontend\",\"Abdullah-Haroon-School\" -Recurse -File -Include *.ts,*.tsx,*.js,*.jsx | Where-Object { $_.FullName -notmatch '\\\\(node_modules|\\.next|\\.vercel|dist)\\\\' } | Select-String -Pattern \"Prep|Nursery|Montessori|KG-1|KG-2|KG1|KG2\" -CaseSensitive:$false"
  - "Get-ChildItem -Path \"abdullah-haroon-school-frontend\" -Recurse -File -Include *.ts,*.tsx | Where-Object { $_.FullName -notmatch '\\\\(node_modules|\\.next|\\.vercel)\\\\' } | Select-String -Pattern \"\\bPrep\\b\" -CaseSensitive:$false"
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node PHR/scripts/create-phr.mjs --title \"Update Student System Classes to Add Montessori KG-1 KG-2 and Remove Prep\" --stage implementation --scope school-frontend --actor \"Antigravity\" --tags \"students,classes,dropdowns,school-frontend\" --prompt \"...\""
tags: ["students", "classes", "dropdowns", "school-frontend"]
---

# PHR-0008: Update Student System Classes to Add Montessori KG-1 KG-2 and Remove Prep

## User Prompt

> update students system and add class montessori, kg-1, and kg-2 and remove prep from dropdowns

---

## Action Summary

Audited both backend models (`student.model.ts`, `fee.model.ts`) and all frontend class selectors to ensure consistent class support across the student ecosystem. Created a single source of truth `SCHOOL_CLASSES` (`Montessori`, `Nursery`, `KG-1`, `KG-2`, `Class 1`–`Class 10`, with `Prep` removed) in `abdullah-haroon-school-frontend/utils/classes.ts`, updated every class dropdown across students, editing, attendance, vouchers, and fee templates, and wired server-side class/category filtering on `/students`. Verified zero remaining `Prep` references in frontend source files, passed TypeScript type checking, and passed the Next.js production build.

---

## Detailed Actions Taken

1. Verified backend `Student` and `FeeStructure` schemas (`Abdullah-Haroon-School/models/student.model.ts`, `fee.model.ts`) store `class_name` as a trimmed string with no restrictive enum, and confirmed `GET /api/data/students` already supports `class_name` and `student_type` query filters.
2. Created `abdullah-haroon-school-frontend/utils/classes.ts` exporting `SCHOOL_CLASSES` containing: `Montessori`, `Nursery`, `KG-1`, `KG-2`, and `Class 1` through `Class 10` (removing `Prep`).
3. Updated the student admission form (`ManualStudentForm.tsx`) to render options from `SCHOOL_CLASSES`.
4. Upgraded `EditStudentModal.tsx` from a plain text input to a `SCHOOL_CLASSES` dropdown (while safely preserving an existing record's legacy value labeled `(Current)` if a historical DB record had a class outside `SCHOOL_CLASSES`, preventing accidental class overwrites during edits).
5. Updated `/students` (`app/students/page.tsx` and `StudentDatabaseView.tsx`) to use `SCHOOL_CLASSES` in the class filter dropdown (removing `Prep`) and wired `selectedClass` and `selectedCategory` directly to `getStudentsApi` server-side filtering across paginated pages.
6. Updated student attendance dropdowns (`StudentAttendanceStatsCards.tsx`, `StudentMonthlyAttendanceModal.tsx`) and the voucher class filter (`app/vouchers/page.tsx`) to use `SCHOOL_CLASSES`.
7. Updated `ManualFeeForm.tsx` placeholder text and attached a `<datalist>` backed by `SCHOOL_CLASSES`, and updated `downloadFeeTemplate` in `utils/excelParser.ts` to replace the `Prep` sample row with `Montessori`, `Nursery`, `KG-1`, `KG-2`, and `Class 1`.
8. Verified zero remaining `\bPrep\b` references across `.ts`/`.tsx` files in `abdullah-haroon-school-frontend`, passed `tsc --noEmit`, and passed `next build`.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `abdullah-haroon-school-frontend/utils/classes.ts` | Created | Centralized `SCHOOL_CLASSES` list (`Montessori`, `Nursery`, `KG-1`, `KG-2`, `Class 1`–`Class 10`). |
| `abdullah-haroon-school-frontend/components/student-upload/ManualStudentForm.tsx` | Modified | Replaced hardcoded class `<option>` list with `SCHOOL_CLASSES` (added Montessori, KG-1, KG-2; removed Prep). |
| `abdullah-haroon-school-frontend/components/students/EditStudentModal.tsx` | Modified | Upgraded `Class / Grade` field to a `SCHOOL_CLASSES` dropdown with safe legacy-value preservation. |
| `abdullah-haroon-school-frontend/components/student-upload/StudentDatabaseView.tsx` | Modified | Replaced class filter dropdown with `SCHOOL_CLASSES` (removed Prep) and lifted filter state to `/students` page. |
| `abdullah-haroon-school-frontend/app/students/page.tsx` | Modified | Wired `selectedClass` and `selectedCategory` filters to `getStudentsApi` for server-side filtering across all pages. |
| `abdullah-haroon-school-frontend/app/vouchers/page.tsx` | Modified | Updated voucher class filter dropdown to use `SCHOOL_CLASSES` (removed Prep). |
| `abdullah-haroon-school-frontend/components/attendance/StudentAttendanceStatsCards.tsx` | Modified | Replaced `CLASS_OPTIONS` with `["All", ...SCHOOL_CLASSES]`. |
| `abdullah-haroon-school-frontend/components/attendance/StudentMonthlyAttendanceModal.tsx` | Modified | Replaced `CLASS_OPTIONS` with `["All", ...SCHOOL_CLASSES]`. |
| `abdullah-haroon-school-frontend/components/fee-upload/ManualFeeForm.tsx` | Modified | Updated class placeholder (removed Prep) and added `SCHOOL_CLASSES` `<datalist>` suggestions. |
| `abdullah-haroon-school-frontend/utils/excelParser.ts` | Modified | Updated `downloadFeeTemplate` sample rows to include `Montessori`, `Nursery`, `KG-1`, `KG-2`, and `Class 1` instead of `Prep`. |
| `PHR/records/PHR-0008-update-student-system-classes-to-add-montessori-kg-1-kg-2-an.prompt.md` | Created | Recorded this engineering action per PHR governance policy. |
| `PHR/INDEX.md` | Modified | Appended PHR-0008 entry to the master PHR index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - `npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit` — passed with exit code `0` (0 errors).
  - `npm run build --prefix "abdullah-haroon-school-frontend"` — passed with exit code `0`; compiled cleanly and generated all 19/19 static pages.
- **Commands / Probes**:
  - Case-insensitive search across all `.ts`/`.tsx` files in `abdullah-haroon-school-frontend` for `\bPrep\b` returned `0` matches.
- **Production DB Hygiene**: Confirmed zero production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: Existing official student records in MongoDB are untouched. If any historical student record currently has a non-standard class value, `EditStudentModal` displays it as `<value> (Current)` until an administrator updates it to one of the standard classes.
- **Follow-ups**: Configure class fee structures for `Montessori`, `KG-1`, and `KG-2` via `/fees/upload` if not already defined in production.
