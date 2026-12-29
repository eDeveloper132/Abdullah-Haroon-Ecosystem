---
id: PHR-0033
title: "Implement Specified Month-Only and Gross Consolidated Pending-Month Student Voucher Generation"
stage: implementation
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T16:56:39+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "PHR/records/PHR-0033-implement-specified-month-only-and-gross-consolidated-pendin.prompt.md"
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
  - "Abdullah-Haroon-School/controllers/voucher.controller.ts"
  - "Abdullah-Haroon-School/controllers/voucher.controller.js"
  - "Abdullah-Haroon-School/controllers/voucher.controller.js.map"
  - "Abdullah-Haroon-School/controllers/voucher.controller.d.ts"
  - "Abdullah-Haroon-School/controllers/voucher.controller.d.ts.map"
  - "Abdullah-Haroon-School/routes/voucher.route.ts"
  - "Abdullah-Haroon-School/routes/voucher.route.js"
  - "Abdullah-Haroon-School/routes/voucher.route.js.map"
  - "Abdullah-Haroon-School/routes/voucher.route.d.ts.map"
  - "abdullah-haroon-school-frontend/types/voucher.ts"
  - "abdullah-haroon-school-frontend/services/api/voucherApi.ts"
  - "abdullah-haroon-school-frontend/app/vouchers/page.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/CreateSingleVoucherModal.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/VoucherTable.tsx"
  - "abdullah-haroon-school-frontend/components/vouchers/Voucher3PartStrip.tsx"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "node -e \"...VOUCHER_MONTH_ONLY_AND_GROSS_ASSERTIONS_PASSED...\""
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Implement Specified Month-Only and Gross Consolidated Pending-Month Student Voucher Generation\" --stage implementation --scope ecosystem --actor \"Antigravity\" --tags \"vouchers,billing,month-only,gross,arrears,3-part-strip\" --prompt \"Student vouchers can be generated month wise like oct fees, november fees, and december fees is pending, so voucher can be generated for specified month only and can also be generated gross.\""
tags: ["vouchers", "billing", "month-only", "gross", "arrears", "3-part-strip"]
---

# PHR-0033: Implement Specified Month-Only and Gross Consolidated Pending-Month Student Voucher Generation

## User Prompt

> Student vouchers can be generated month wise like oct fees, november fees, and december fees is pending, so voucher can be generated for specified month only and can also be generated gross.

---

## Action Summary

Implemented full dual-mode student fee voucher generation across both **Bulk Monthly Generation** and **Single Student Voucher Issuance** while strictly preserving the Orphanage zero-fee exemption, No-Discounts policy, and sequential tamper-proof `VCH-YYYYMM-XXX` / `REC-YYYYMM-XXX` numbering:

1. **Specified Month Only Mode (`voucher_mode: "month_only"`)**: Generates a voucher strictly for the chosen `billing_month` (e.g., `2026-10`, `2026-11`, or `2026-12`) with `previous_arrears = 0`, `included_months = [billing_month]`, and `total_payable = monthly_fee`.
2. **Gross Consolidated Mode (`voucher_mode: "gross"`)**: Consolidates all pending unpaid/partial prior months (or explicitly selected pending months such as Oct + Nov + Dec — including unbilled prior pending months billed at the student's official locked monthly fee) into one Gross Total Payable voucher with itemized `arrears_breakdown` and `included_months`.
3. **Non-Compounding Mixed-Mode Arrears & Gross Settlement/Reversal Integrity**:
   - Added `computeNonCompoundingArrears()` so consecutive `month_only` unpaid vouchers accumulate cleanly (catching unpaid earlier months even if a later `month_only` month was paid) while stopping at any prior `gross`/legacy voucher to guarantee zero double-counting.
   - Paying a Gross voucher in full atomically marks referenced prior unpaid/partial vouchers in `arrears_breakdown` as settled (`SETTLED_VIA_GROSS_VOUCHER`) with zero duplicate `FeePayment` cash entries, and Admin payment reversal restores those prior voucher balances cleanly (`GROSS_SETTLEMENT_REVERSED`).
4. **Pending Months Preview, Table Badges & Itemized 3-Part Strip Print**:
   - Added read-only `GET /api/vouchers/pending-months?gr_number=...` (Admin & Cashier) powering the upgraded `CreateSingleVoucherModal` with live student info, clickable unpaid-voucher chips, unbilled prior-month adder, and live Gross Total preview.
   - Updated `/vouchers` bulk toolbar with a `Month Only` vs. `Gross (With Pending)` toggle, added `Month Only` / `Gross (Nm)` badges in `VoucherTable`, and rendered itemized pending-month breakdowns + covered-months banner on all 3 copies of `Voucher3PartStrip`.

---

## Detailed Actions Taken

1. **Backend Voucher Schema (`models/voucher.model.ts`)**:
   - Added `voucher_mode` (`"month_only" | "gross"`), `included_months: string[]`, `arrears_breakdown: Array<{ billing_month, voucher_no, amount }>`, `settled_by_voucher_no`, and `pre_settlement_balance`.
2. **Backend Voucher Service (`services/voucher.service.ts`)**:
   - Implemented `normalizeVoucherMode()` and `computeNonCompoundingArrears()`.
   - Updated `generateMonthlyVouchers()` and `createSingleVoucher()` to support `voucher_mode: "month_only"` and `"gross"` (plus explicit `pending_months: string[]` validation rejecting already-paid/exempt months and enforcing locked official monthly tuition).
   - Updated `collectFee()` and `reverseFeeCollection()` inside their transactions to settle/restore consolidated prior vouchers cleanly.
   - Added read-only `getStudentPendingMonthsSummary(grNumber)`.
3. **Backend Routes & Controller (`controllers/voucher.controller.ts`, `routes/voucher.route.ts`)**:
   - Wired `voucher_mode` and `pending_months` through `POST /api/vouchers/generate` and `POST /api/vouchers/create-single`, and added `GET /api/vouchers/pending-months`.
4. **Frontend UI & Print (`types/voucher.ts`, `services/api/voucherApi.ts`, `app/vouchers/page.tsx`, `CreateSingleVoucherModal.tsx`, `VoucherTable.tsx`, `Voucher3PartStrip.tsx`)**:
   - Added `Month Only` vs `Gross (With Pending)` toggle on `/vouchers` bulk generation.
   - Rebuilt `CreateSingleVoucherModal` with mode switcher, live `Check Pending` preview, clickable existing unpaid prior vouchers, `+ Add Pending Month` selector for unbilled pending months, and live Gross Total summary.
   - Added mode badges in `VoucherTable` and itemized pending-month breakdown lines + covered-months banner on all 3 copies of `Voucher3PartStrip`.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `Abdullah-Haroon-School/models/voucher.model.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Added `voucher_mode`, `included_months`, `arrears_breakdown`, `settled_by_voucher_no`, `pre_settlement_balance` |
| `Abdullah-Haroon-School/services/voucher.service.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Implemented `month_only` vs `gross` generation, `computeNonCompoundingArrears`, `pending_months` consolidation, gross settlement/reversal sync, and `getStudentPendingMonthsSummary` |
| `Abdullah-Haroon-School/controllers/voucher.controller.ts` (+ `.js`, `.js.map`, `.d.ts`, `.d.ts.map`) | Modified | Forwarded `voucher_mode`/`pending_months` and added `getStudentPendingMonthsHandler` |
| `Abdullah-Haroon-School/routes/voucher.route.ts` (+ `.js`, `.js.map`, `.d.ts.map`) | Modified | Added `GET /api/vouchers/pending-months` |
| `abdullah-haroon-school-frontend/types/voucher.ts` | Modified | Added `VoucherMode`, `ArrearsBreakdownItem`, `StudentPendingMonthsResponse`, and extended `FeeVoucherRecord` |
| `abdullah-haroon-school-frontend/services/api/voucherApi.ts` | Modified | Added `voucher_mode`/`pending_months` parameters and `getStudentPendingMonthsApi` |
| `abdullah-haroon-school-frontend/app/vouchers/page.tsx` | Modified | Added `Month Only` vs `Gross (With Pending)` toggle for bulk monthly generation |
| `abdullah-haroon-school-frontend/components/vouchers/CreateSingleVoucherModal.tsx` | Modified | Added Specified Month Only vs Gross Consolidated mode selector, live pending-months checker, unbilled prior-month chips, and live Gross preview |
| `abdullah-haroon-school-frontend/components/vouchers/VoucherTable.tsx` | Modified | Added `Month Only` and `Gross (Nm)` badges in the Month column |
| `abdullah-haroon-school-frontend/components/vouchers/Voucher3PartStrip.tsx` | Modified | Rendered covered-months banner and itemized pending-month arrears breakdown on Bank, School, and Student copies |
| `PHR/records/PHR-0033-implement-specified-month-only-and-gross-consolidated-pendin.prompt.md` | Created | Recorded dual-mode voucher implementation and verification ledger |
| `PHR/INDEX.md` | Modified | Indexed `PHR-0033` |

---

## Verification & Checks

- **Backend Build (`npm run build --prefix "Abdullah-Haroon-School"`)**: Passed (`tsc` exit code 0).
- **Frontend Typecheck (`npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit`)**: Passed (exit code 0).
- **Frontend Production Build (`npm run build --prefix "abdullah-haroon-school-frontend"`)**: Passed (`next build --webpack` exit code 0, 25/25 routes compiled cleanly).
- **Non-Compounding Multi-Month Arrears Assertions**: Passed (`VOUCHER_MONTH_ONLY_AND_GROSS_ASSERTIONS_PASSED` — verified Oct+Nov `month_only` summation, skipped paid `month_only` month catching earlier unpaid month, `gross` zero-compounding stop, paid `gross` zero arrears, and mixed `gross` + `month_only` accumulation).
- **Production DB Hygiene**: Confirmed zero database writes, zero sample records inserted, and zero production student/fee/voucher/user records mutated.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: None. Orphanage zero-fee exemption, No-Discounts locked tuition policy, and sequential `VCH-YYYYMM-XXX` / `REC-YYYYMM-XXX` rules remain strictly enforced in both modes.
- **Follow-ups**: Deploy the updated backend and frontend (or test locally with `BACKEND_URL=http://localhost:3500`) to use both Month-Only and Gross voucher generation live.
