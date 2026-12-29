---
id: PHR-0034
title: "Audit PHR-0033 Gross and Month-Only Voucher Generation"
stage: audit
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T17:01:40+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0034-audit-phr-0033-gross-and-month-only-voucher-generation.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0033 Gross and Month-Only Voucher Generation\" --stage audit --scope ecosystem --actor \"Copilot\" --tags \"audit,vouchers,billing,arrears,settlement,reversal\" --prompt \"[PHR-0033-implement-specified-month-only-and-gross-consolidated-pendin.prompt.md](file:///d%3A/Abdullah%20Haroon%20Systems/PHR/records/PHR-0033-implement-specified-month-only-and-gross-consolidated-pendin.prompt.md)\""
  - "git status --short"
  - "git diff --stat"
tags: ["audit", "vouchers", "billing", "arrears", "settlement", "reversal"]
---

# PHR-0034: Audit PHR-0033 Gross and Month-Only Voucher Generation

## User Prompt

> [PHR-0033-implement-specified-month-only-and-gross-consolidated-pendin.prompt.md](file:///d%3A/Abdullah%20Haroon%20Systems/PHR/records/PHR-0033-implement-specified-month-only-and-gross-consolidated-pendin.prompt.md)

---

## Action Summary

Audited PHR-0033 against its backend voucher service/model/routes and the frontend voucher workflow, including settlement, reversal, and aggregate statistics. Type checks and builds pass, but multiple accounting-integrity gaps make Gross mode unsafe for production use until its treatment of constituent pending invoices and partial payments is defined and enforced. No production database writes were made.

---

## Detailed Actions Taken

1. Compared PHR-0033's feature and verification claims with the implementation and repository state.
2. Traced implicit and explicit pending-month aggregation, full and partial collection, prior-voucher settlement, reversal, and voucher statistics.
3. Reviewed the pending-month endpoint's route-level operator/role protection and the modal's default month selection and preview behavior.
4. Ran backend build, frontend TypeScript check, and frontend production build. The PHR claims a focused helper assertion, but no persistent test containing that assertion was found in the repository.
5. Created this audit record and indexed it.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0033-implement-specified-month-only-and-gross-consolidated-pendin.prompt.md` | Reviewed | Compared claimed behavior, changed-file ledger, and validation evidence with source. |
| `Abdullah-Haroon-School/services/voucher.service.ts` | Reviewed | Traced arrears aggregation, explicit month selection, payment, settlement, reversal, and stats. |
| `Abdullah-Haroon-School/models/voucher.model.ts` | Reviewed | Checked fields representing included months and linked gross settlement state. |
| `Abdullah-Haroon-School/controllers/voucher.controller.ts` | Reviewed | Checked request forwarding and preview endpoint behavior. |
| `Abdullah-Haroon-School/routes/voucher.route.ts` | Reviewed | Checked route registration; global mount applies active-operator and Admin/Cashier guards. |
| `abdullah-haroon-school-frontend/components/vouchers/CreateSingleVoucherModal.tsx` | Reviewed | Traced selected pending months and preview/submission behavior. |
| `abdullah-haroon-school-frontend/components/vouchers/Voucher3PartStrip.tsx` | Reviewed | Checked itemized included-month display. |
| `PHR/records/PHR-0034-audit-phr-0033-gross-and-month-only-voucher-generation.prompt.md` | Created | Recorded audit findings and verification. |
| `PHR/INDEX.md` | Modified | Added PHR-0034. |

---

## Verification & Checks

- **Typecheck / Build**:
  - Backend `npm run build --prefix "Abdullah-Haroon-School"` passed.
  - Frontend `npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit` passed.
  - Frontend `npm run build --prefix "abdullah-haroon-school-frontend"` passed and generated 25/25 routes. Existing Next.js lockfile-root and deprecated middleware warnings remain.
- **Commands / Probes**: Inspected the PHR, changed-file status, service/model/controller/routes, frontend modal/print component, and stats aggregation. The claimed inline arrears assertions are not retained as a test file; they were not independently reproducible from the repository.
- **Production DB Hygiene**: No DB connection or writes were used; no sample or test records were created.

---

## Outcome & Follow-ups

- **Outcome**: Audit completed; Gross mode has blocking accounting-integrity risks.
- **Risks / Notes**:
  - **High — Duplicate collection on open or partial Gross vouchers:** Creating a Gross voucher leaves referenced prior Unpaid/Partial vouchers independently collectible. Those source vouchers are only marked Paid after the Gross voucher is fully paid. A partial Gross payment therefore leaves both the Gross balance and source balances open; paying a source voucher after Gross issuance also does not reduce the Gross balance. Either path can collect the same month twice. Prior-source mutations at full settlement do not correct the earlier exposure.
  - **High — Explicit month selection can double-count months already embedded in a prior Gross voucher:** The explicit-selection path looks up a voucher by its own `billing_month` and does not consult that voucher's `included_months`. If an unpaid prior Gross voucher includes October and November but is dated November, adding October as an unbilled month and selecting November adds October's fee plus the full November Gross voucher balance, which already includes October.
  - **High — Consolidated voucher totals are not normalized in aggregate stats:** `computeVoucherStats` sums each stored voucher's full `total_payable` and pending `balance_remaining`. A new Gross voucher repeats amounts represented by source vouchers, so billed and pending dashboard totals can be overstated while both representations remain active; billed totals remain duplicated even after source records are marked Paid.
  - **Medium — Unknown mode values silently become Gross:** `normalizeVoucherMode` maps every value except exact `month_only` to `gross`. Malformed or future client values therefore select the higher-charge behavior instead of returning a validation error.
  - **Positive:** Month-only sets prior arrears to zero; pending-month preview is protected by the `/api/vouchers` active-operator and Admin/Cashier mount guards; builds pass.
- **Follow-up Questions**:
  1. When a Gross voucher is issued, should constituent prior vouchers be locked/superseded immediately, with rollback if the Gross voucher is cancelled, or should payments be allocated against individual months so source-voucher collection reduces the Gross balance?
  2. Can a previous Gross voucher's included months be selected again individually? The current explicit selector needs overlap exclusion or month-level balance reconciliation.
  3. Should voucher statistics report original assessed charges, consolidated payable obligations, or both as separate measures? They currently sum overlapping voucher records.
  4. Should an invalid `voucher_mode` be rejected with HTTP 400 rather than defaulting to Gross?
