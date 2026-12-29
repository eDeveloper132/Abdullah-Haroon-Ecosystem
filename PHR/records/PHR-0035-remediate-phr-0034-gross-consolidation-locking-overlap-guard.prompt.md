---
id: PHR-0035
title: "Remediate PHR-0034 Gross Consolidation Locking Overlap Guard Deduplicated Stats Strict Mode Validation and Persistent Tests"
stage: bugfix
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T17:08:49+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "Abdullah-Haroon-School/tests/voucher-modes.test.mjs"
  - "PHR/records/PHR-0035-remediate-phr-0034-gross-consolidation-locking-overlap-guard.prompt.md"
files_modified:
  - "Abdullah-Haroon-School/models/voucher.model.ts"
  - "Abdullah-Haroon-School/models/voucher.model.js"
  - "Abdullah-Haroon-School/models/voucher.model.js.map"
  - "Abdullah-Haroon-School/models/voucher.model.d.ts"
  - "Abdullah-Haroon-School/models/voucher.model.d.ts.map"
  - "Abdullah-Haroon-School/services/voucher.service.ts"
  - "Abdullah-Haroon-School/services/voucher.service.js"
  - "Abdullah-Haroon-School/services/voucher.service.js.map"
  - "Abdullah-Haroon-School/services/voucher.service.d.ts"
  - "Abdullah-Haroon-School/services/voucher.service.d.ts.map"
  - "Abdullah-Haroon-School/services/student.service.ts"
  - "Abdullah-Haroon-School/services/student.service.js"
  - "Abdullah-Haroon-School/services/student.service.js.map"
  - "Abdullah-Haroon-School/services/student.service.d.ts.map"
  - "Abdullah-Haroon-School/controllers/voucher.controller.ts"
  - "Abdullah-Haroon-School/controllers/voucher.controller.js"
  - "Abdullah-Haroon-School/controllers/voucher.controller.js.map"
  - "Abdullah-Haroon-School/controllers/voucher.controller.d.ts.map"
  - "abdullah-haroon-school-frontend/types/voucher.ts"
  - "abdullah-haroon-school-frontend/components/vouchers/VoucherTable.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/CreateSingleVoucherModal.tsx"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "node Abdullah-Haroon-School/tests/voucher-modes.test.mjs"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Remediate PHR-0034 Gross Consolidation Locking Overlap Guard Deduplicated Stats Strict Mode Validation and Persistent Tests\" --stage bugfix --scope ecosystem --actor \"Antigravity\" --tags \"vouchers,accounting-integrity,gross-consolidation,overlap-guard,stats,tests\" --prompt \"read phr 0034 -> Pick answers for yourself after analyzing safest and creative\""
tags: ["vouchers", "accounting-integrity", "gross-consolidation", "overlap-guard", "stats", "tests"]
---

# PHR-0035: Remediate PHR-0034 Gross Consolidation Locking Overlap Guard Deduplicated Stats Strict Mode Validation and Persistent Tests

## User Prompt

> read phr 0034 -> Pick answers for yourself after analyzing safest and creative

---

## Action Summary

Closed every blocking accounting-integrity finding and verification gap identified in `PHR-0034`:

1. **Immediate Consolidation Locking on Gross Voucher Issuance (High #1)**:
   - Added `consolidated_into_voucher_no` to `FeeVoucher`. Both bulk (`generateMonthlyVouchers`) and single (`createSingleVoucher`) Gross voucher creation immediately lock all constituent prior Unpaid/Partial vouchers to `consolidated_into_voucher_no = grossVoucher.voucher_no`.
   - `collectFee` refuses independent collection on any locked constituent voucher (`"Voucher #... has been consolidated into Gross Voucher #..."`), completely eliminating double collection during open or partial Gross payments.
   - Deleting an unpaid Gross voucher (`deleteVoucherById` / `batchDeleteVouchers`) atomically unlocks its constituent prior vouchers (`GROSS_CONSOLIDATION_RELEASED`); deleting a locked constituent voucher directly is blocked (`HTTP 409`).
   - Reversing a paid Gross voucher restores constituent voucher balances while keeping them locked to the Gross voucher until it is re-collected or deleted.
2. **Strict `included_months` Overlap Guard (High #2)**:
   - Added pure `resolveExplicitPendingMonths()` checking all existing student vouchers' `included_months` and `billing_month` (both Paid/Exempt and Unpaid/Partial) before generating an explicit Gross voucher — rejecting any overlap with HTTP `400` so a month embedded inside an earlier Gross voucher can never be double-billed.
   - Updated `getStudentPendingMonthsSummary` and `CreateSingleVoucherModal` to filter out superseded vouchers, show `[Nm]` coverage on prior Gross chips, and warn before adding an already-covered month.
3. **Deduplicated Aggregate Statistics & Student Ledger Totals (High #3)**:
   - Added pure `summarizeVoucherStats()` used by `computeVoucherStats` so superseded vouchers (`consolidated_into_voucher_no != null`) contribute only actual pre-consolidation cash paid (`amount_paid`) and `0` to `totalPending`, `unpaidCount`, `partialCount`, and rolled-over `totalBilled`, plus prevented `totalCollected` fallback double-counting on `settled_by_voucher_no` rows.
   - Updated `getStudentFeeLedger` in `student.service.ts` to include unbilled `arrears_breakdown` months (`voucher_no == null`) in `totalBilled` and prevent `totalPaid` double-counting on gross-settled source vouchers.
4. **Strict `voucher_mode` Validation (`400`) & Persistent Automated Test Suite (Medium #4 + Verification)**:
   - Added `parseVoucherMode()` rejecting unknown non-empty values with HTTP `400` (while keeping omitted/empty defaults backward-compatible as `"gross"`).
   - Added persistent, zero-DB repeatable test suite `Abdullah-Haroon-School/tests/voucher-modes.test.mjs` covering all 4 invariants.

---

## Detailed Actions Taken

1. **Schema & Backend Accounting Logic (`models/voucher.model.ts`, `services/voucher.service.ts`, `controllers/voucher.controller.ts`, `services/student.service.ts`)**:
   - Added indexed `consolidated_into_voucher_no` field to `FeeVoucher`.
   - Replaced silent fallback with strict `parseVoucherMode()`.
   - Added `resolveExplicitPendingMonths()` and `summarizeVoucherStats()`, updated `computeNonCompoundingArrears()` to skip consolidated vouchers, locked constituent vouchers immediately upon bulk/single Gross issuance, blocked collection/deletion on locked vouchers, unlocked constituent vouchers upon Gross deletion, and deduplicated `computeVoucherStats` & `getStudentFeeLedger`.
2. **Frontend Consolidation UX (`types/voucher.ts`, `VoucherTable.tsx`, `CreateSingleVoucherModal.tsx`)**:
   - Displayed `Consolidated → VCH-...` status badges and hid `Collect` and `Delete` actions (desktop + mobile drawer) on superseded vouchers.
   - Updated `CreateSingleVoucherModal` to guard against adding months already embedded in prior unpaid Gross vouchers.
3. **Persistent Test Suite (`Abdullah-Haroon-School/tests/voucher-modes.test.mjs`)**:
   - Authored and executed repeatable assertions verifying strict mode validation, non-compounding arrears, overlap rejection, and deduplicated open/partial/settled Gross statistics.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/models/voucher.model.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Added indexed `consolidated_into_voucher_no` field |
| `Abdullah-Haroon-School/services/voucher.service.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Added `parseVoucherMode`, `resolveExplicitPendingMonths`, `summarizeVoucherStats`, immediate consolidation locking, delete unlock rollback, and deduplicated stats |
| `Abdullah-Haroon-School/services/student.service.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Updated `getStudentFeeLedger` to account for unbilled gross months and prevent gross-settlement `totalPaid` double-counting |
| `Abdullah-Haroon-School/controllers/voucher.controller.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Returned HTTP `400` on strict `voucher_mode` validation errors in `createSingleVoucherHandler` |
| `Abdullah-Haroon-School/tests/voucher-modes.test.mjs` | Created | Persistent zero-DB automated test suite for PHR-0033 / PHR-0034 invariants |
| `abdullah-haroon-school-frontend/types/voucher.ts` | Modified | Added `consolidated_into_voucher_no`, `settled_by_voucher_no`, `coveredUnpaidMonths`, `supersededCount` |
| `abdullah-haroon-school-frontend/components/vouchers/VoucherTable.tsx` | Modified | Displayed `Consolidated → VCH-...` badge and hid Collect/Delete on locked vouchers (desktop + mobile drawer) |
| `abdullah-haroon-school-frontend/components/vouchers/CreateSingleVoucherModal.tsx` | Modified | Guarded against adding months already embedded in existing Gross vouchers and showed `[Nm]` coverage |
| `PHR/records/PHR-0035-remediate-phr-0034-gross-consolidation-locking-overlap-guard.prompt.md` | Created | Recorded PHR-0034 remediation and complete file ledger |
| `PHR/INDEX.md` | Modified | Indexed `PHR-0035` |

---

## Verification & Checks

- **Backend Build (`npm run build --prefix "Abdullah-Haroon-School"`)**: Passed (`tsc` exit code 0).
- **Frontend Typecheck (`npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit`)**: Passed (exit code 0).
- **Frontend Production Build (`npm run build --prefix "abdullah-haroon-school-frontend"`)**: Passed (`next build --webpack` exit code 0, 25/25 routes compiled cleanly).
- **Persistent Unit Test Suite (`node Abdullah-Haroon-School/tests/voucher-modes.test.mjs`)**: Passed (`ALL_VOUCHER_ACCOUNTING_INVARIANT_TESTS_PASSED`, exit code 0).
- **Production DB Hygiene**: Confirmed zero database connections, zero mutations, and zero sample/test records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: None. All four PHR-0034 accounting-integrity findings (duplicate collection on open/partial Gross vouchers, explicit month overlap double-counting, aggregate stats overstatement, and silent unknown-mode fallback) are closed and covered by a repeatable test file.
- **Follow-ups**: Deploy the updated backend and frontend (or run locally with `BACKEND_URL=http://localhost:3500`) to use the hardened Month-Only and Gross voucher workflows live.
