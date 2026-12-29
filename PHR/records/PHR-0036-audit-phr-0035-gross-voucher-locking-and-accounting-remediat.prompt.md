---
id: PHR-0036
title: "Audit PHR-0035 Gross Voucher Locking and Accounting Remediation"
stage: audit
scope: ecosystem
date: 2026-12-29
timestamp: 2026-12-29T17:13:29+05:00
branch: main
actor: "Copilot"
status: completed
files_created:
  - "PHR/records/PHR-0036-audit-phr-0035-gross-voucher-locking-and-accounting-remediat.prompt.md"
files_modified:
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npm run build --prefix \"Abdullah-Haroon-School\""
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "node Abdullah-Haroon-School/tests/voucher-modes.test.mjs"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node Abdullah-Haroon-School/tests/voucher-modes.test.mjs"
  - "node PHR/scripts/create-phr.mjs --title \"Audit PHR-0035 Gross Voucher Locking and Accounting Remediation\" --stage audit --scope ecosystem --actor \"Copilot\" --tags \"audit,vouchers,accounting-integrity,transactions,concurrency,validation,tests\" --prompt \"[PHR-0035-remediate-phr-0034-gross-consolidation-locking-overlap-guard.prompt.md](file:///d%3A/Abdullah%20Haroon%20Systems/PHR/records/PHR-0035-remediate-phr-0034-gross-consolidation-locking-overlap-guard.prompt.md)\""
tags: ["audit", "vouchers", "accounting-integrity", "transactions", "concurrency", "validation", "tests"]
---

# PHR-0036: Audit PHR-0035 Gross Voucher Locking and Accounting Remediation

## User Prompt

> [PHR-0035-remediate-phr-0034-gross-consolidation-locking-overlap-guard.prompt.md](file:///d%3A/Abdullah%20Haroon%20Systems/PHR/records/PHR-0035-remediate-phr-0034-gross-consolidation-locking-overlap-guard.prompt.md)

---

## Action Summary

Audited PHR-0035's claimed Gross-voucher locking, overlap validation, deduplicated statistics, strict mode validation, and automated tests against the backend, frontend, and test source. The pure calculations and builds pass, and the overlap/statistics logic addresses the earlier findings. However, collection can race a lock, and voucher creation/locking is not atomic in the bulk path or on standalone transaction fallback; the current tests do not exercise those persistence/concurrency guarantees.

---

## Detailed Actions Taken

1. Reviewed PHR-0035 claims and its focused no-database test suite.
2. Traced explicit/implicit arrears calculation, Gross issuance and constituent locking, collection guards and update predicates, deletion/unlock flows, statistics, student ledger totals, and UI controls.
3. Checked controller validation for non-string `voucher_mode` values and batch-delete protection counts.
4. Ran backend build, frontend typecheck/build, and the invariant tests; reran the tests after backend compilation to ensure they used the current generated service module.
5. Created this audit record and indexed it. No database connection or write was used.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `PHR/records/PHR-0035-remediate-phr-0034-gross-consolidation-locking-overlap-guard.prompt.md` | Reviewed | Compared remediation claims and validation ledger with source behavior. |
| `Abdullah-Haroon-School/services/voucher.service.ts` | Reviewed | Traced mode validation, overlap resolution, Gross locking, collection atomicity, release, stats, and ledger-facing data. |
| `Abdullah-Haroon-School/controllers/voucher.controller.ts` | Reviewed | Checked invalid-mode request forwarding and HTTP error mapping. |
| `Abdullah-Haroon-School/models/voucher.model.ts` | Reviewed | Checked the consolidated-voucher state field and schema behavior. |
| `Abdullah-Haroon-School/services/student.service.ts` | Reviewed | Checked student-ledger billed/paid calculations. |
| `Abdullah-Haroon-School/tests/voucher-modes.test.mjs` | Reviewed | Verified assertions cover pure helpers, not persisted locking, transaction failure, or concurrent collection. |
| `abdullah-haroon-school-frontend/components/vouchers/VoucherTable.tsx` | Reviewed | Checked collect/delete UI gating for consolidated vouchers. |
| `abdullah-haroon-school-frontend/components/vouchers/CreateSingleVoucherModal.tsx` | Reviewed | Checked covered-month preview and selection guards. |
| `PHR/records/PHR-0036-audit-phr-0035-gross-voucher-locking-and-accounting-remediat.prompt.md` | Created | Recorded audit findings and verification. |
| `PHR/INDEX.md` | Modified | Added PHR-0036. |

---

## Verification & Checks

- **Typecheck / Build**:
  - Backend `npm run build --prefix "Abdullah-Haroon-School"` passed.
  - Frontend `npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit` passed.
  - Frontend `npm run build --prefix "abdullah-haroon-school-frontend"` passed and generated 25/25 routes. Existing Next.js lockfile-root and deprecated middleware warnings remain.
- **Commands / Probes**: `node Abdullah-Haroon-School/tests/voucher-modes.test.mjs` passed (`ALL_VOUCHER_ACCOUNTING_INVARIANT_TESTS_PASSED`) and was rerun after backend build. Source inspection confirms the test imports only `parseVoucherMode`, `computeNonCompoundingArrears`, `resolveExplicitPendingMonths`, and `summarizeVoucherStats`; it does not prove that persisted locks are written/released atomically or survive races.
- **Production DB Hygiene**: No DB connection or writes were used; no sample or test records were created.

---

## Outcome & Follow-ups

- **Outcome**: Audit completed; calculation fixes are present, but Gross consolidation still has operational integrity gaps.
- **Risks / Notes**:
  - **High — Lock check/write race permits duplicate collection:** `collectFee` checks `consolidated_into_voucher_no` on a voucher fetched before the transaction. Its later `findOneAndUpdate` predicate checks only `_id`, payment status, and `amount_paid`; it does not require the voucher to remain unconsolidated. A collection request that read the source voucher before Gross locking can still update it after the lock is applied.
  - **High — Bulk Gross issue and constituent locks are separate writes:** `generateMonthlyVouchers` inserts Gross vouchers with `insertMany` and then separately issues `bulkWrite` locks, without a shared transaction or verification that each intended constituent matched. A lock-write failure or a constituent that changed state in between can leave a Gross voucher posted with stale arrears and the original source still independently payable. Single creation/deletion use `runWithOptionalTransaction`, but that helper deliberately falls back to direct sequential writes on standalone MongoDB, so those operations are not atomic in that deployment mode either.
  - **Medium — Non-string single-voucher mode bypasses strict validation:** The controller converts every non-string `body.voucher_mode` to `undefined`; `parseVoucherMode(undefined)` intentionally defaults to Gross. Thus numbers, arrays, and objects do not receive the claimed HTTP 400 on `POST /api/vouchers/create-single`. The pure parser tests do not exercise this controller boundary.
  - **Low — Batch-delete protected count is not scoped to the requested IDs:** `paidProtectedCount` spreads `targetFilter` (which contains `$or`) and then supplies another `$or`, overwriting the ID/voucher restriction. The deletion query itself remains scoped, but the reported protected count/message can reflect unrelated vouchers in the collection.
  - **Test gap:** The persistent suite verifies the parser and pure calculation helpers, including overlap and aggregate examples, but has no test of model persistence, issue/delete rollback, collection lock races, standalone fallback, or HTTP controller validation.
  - **Positive:** Explicit month-overlap protection, deduplicated totals, string-mode validation, display gating, and the pure helper cases pass the inspected checks.
- **Follow-up Questions**:
  1. Should Gross issuance be disabled on standalone MongoDB deployments unless a safe transactional/compensating strategy is available?
  2. Can collection atomically require the source voucher to remain unconsolidated, with a matching strategy that also prevents simultaneous Gross issuance from using a balance already being paid?
  3. Should single-voucher controller inputs preserve `unknown` values for `parseVoucherMode` to reject, rather than converting non-strings to the backward-compatible default?
  4. Should a subsequent test use mocked model operations/failure injection to verify lock persistence, release, and concurrent collection guards without connecting to production DB?
