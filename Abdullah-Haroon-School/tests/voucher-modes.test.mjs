#!/usr/bin/env node
/**
 * Persistent Unit Test Suite for Voucher Generation Modes, Overlap Guards,
 * Consolidation Locking, and Deduplicated Aggregate Statistics (PHR-0033 / PHR-0034).
 *
 * Strictly zero database connections or mutations.
 * Run:
 *   node Abdullah-Haroon-School/tests/voucher-modes.test.mjs
 */

import assert from "node:assert/strict";
import {
  parseVoucherMode,
  computeNonCompoundingArrears,
  resolveExplicitPendingMonths,
  summarizeVoucherStats,
} from "../services/voucher.service.js";

// 1. Strict voucher_mode validation
assert.equal(parseVoucherMode(undefined), "gross");
assert.equal(parseVoucherMode(null), "gross");
assert.equal(parseVoucherMode(""), "gross");
assert.equal(parseVoucherMode("month_only"), "month_only");
assert.equal(parseVoucherMode("MONTH_ONLY"), "month_only");
assert.equal(parseVoucherMode("gross"), "gross");
assert.equal(parseVoucherMode("  GROSS "), "gross");

for (const bad of ["invalid", "all", "consolidated", "partial", 123, {}]) {
  assert.throws(
    () => parseVoucherMode(bad),
    (err) => err?.statusCode === 400 && /Invalid voucher_mode/.test(err.message),
    `Expected HTTP 400 error for invalid voucher_mode: ${String(bad)}`
  );
}

// 2. Non-compounding arrears calculation (computeNonCompoundingArrears)
// 2a. Oct + Nov both month_only Unpaid -> Dec Gross accumulates 5000
const c1 = computeNonCompoundingArrears([
  {
    voucher_no: "VCH-202611-001",
    billing_month: "2026-11",
    voucher_mode: "month_only",
    payment_status: "Unpaid",
    balance_remaining: 2500,
  },
  {
    voucher_no: "VCH-202610-001",
    billing_month: "2026-10",
    voucher_mode: "month_only",
    payment_status: "Unpaid",
    balance_remaining: 2500,
  },
]);
assert.equal(c1.totalArrears, 5000);
assert.deepEqual(c1.priorMonths, ["2026-10", "2026-11"]);
assert.equal(c1.breakdown.length, 2);

// 2b. Oct month_only Unpaid + Nov month_only Paid -> Dec Gross still includes Oct (2500)
const c2 = computeNonCompoundingArrears([
  {
    voucher_no: "VCH-202611-001",
    billing_month: "2026-11",
    voucher_mode: "month_only",
    payment_status: "Paid",
    balance_remaining: 0,
  },
  {
    voucher_no: "VCH-202610-001",
    billing_month: "2026-10",
    voucher_mode: "month_only",
    payment_status: "Unpaid",
    balance_remaining: 2500,
  },
]);
assert.equal(c2.totalArrears, 2500);
assert.deepEqual(c2.priorMonths, ["2026-10"]);

// 2c. Oct gross Unpaid (2500) + Nov gross Unpaid (5000) -> Dec Gross = 5000 (zero compounding)
const c3 = computeNonCompoundingArrears([
  {
    voucher_no: "VCH-202611-001",
    billing_month: "2026-11",
    voucher_mode: "gross",
    payment_status: "Unpaid",
    balance_remaining: 5000,
    included_months: ["2026-10", "2026-11"],
  },
  {
    voucher_no: "VCH-202610-001",
    billing_month: "2026-10",
    voucher_mode: "gross",
    payment_status: "Unpaid",
    balance_remaining: 2500,
    included_months: ["2026-10"],
    consolidated_into_voucher_no: "VCH-202611-001",
  },
]);
assert.equal(c3.totalArrears, 5000);
assert.deepEqual(c3.priorMonths, ["2026-10", "2026-11"]);

// 2d. Oct gross Unpaid + Nov gross Paid -> Dec Gross = 0
const c4 = computeNonCompoundingArrears([
  {
    voucher_no: "VCH-202611-001",
    billing_month: "2026-11",
    voucher_mode: "gross",
    payment_status: "Paid",
    balance_remaining: 0,
  },
  {
    voucher_no: "VCH-202610-001",
    billing_month: "2026-10",
    voucher_mode: "gross",
    payment_status: "Unpaid",
    balance_remaining: 2500,
    consolidated_into_voucher_no: "VCH-202611-001",
  },
]);
assert.equal(c4.totalArrears, 0);
assert.deepEqual(c4.priorMonths, []);

// 2e. Skips vouchers already consolidated into a newer gross voucher
const c5 = computeNonCompoundingArrears([
  {
    voucher_no: "VCH-202611-001",
    billing_month: "2026-11",
    voucher_mode: "month_only",
    payment_status: "Unpaid",
    balance_remaining: 2500,
    consolidated_into_voucher_no: "VCH-202612-001",
  },
  {
    voucher_no: "VCH-202610-001",
    billing_month: "2026-10",
    voucher_mode: "month_only",
    payment_status: "Unpaid",
    balance_remaining: 2500,
  },
]);
assert.equal(c5.totalArrears, 2500);
assert.deepEqual(c5.priorMonths, ["2026-10"]);

// 3. Explicit pending-month overlap guard (resolveExplicitPendingMonths)
// 3a. Blocks selecting Oct (unbilled) + Nov (existing Gross covering Oct+Nov) -> prevents double-counting Oct!
const overlap1 = resolveExplicitPendingMonths(
  "2026-12",
  ["2026-10", "2026-11", "2026-12"],
  [
    {
      voucher_no: "VCH-202611-001",
      billing_month: "2026-11",
      voucher_mode: "gross",
      payment_status: "Unpaid",
      balance_remaining: 5000,
      included_months: ["2026-10", "2026-11"],
    },
  ],
  2500
);
assert.equal(overlap1.ok, false);
assert.match(overlap1.message, /Overlap|already included/i);

// 3b. Blocks selecting Oct alone when Oct is already embedded inside unpaid Nov Gross voucher
const overlap2 = resolveExplicitPendingMonths(
  "2026-12",
  ["2026-10", "2026-12"],
  [
    {
      voucher_no: "VCH-202611-001",
      billing_month: "2026-11",
      voucher_mode: "gross",
      payment_status: "Unpaid",
      balance_remaining: 5000,
      included_months: ["2026-10", "2026-11"],
    },
  ],
  2500
);
assert.equal(overlap2.ok, false);
assert.match(overlap2.message, /already included/i);

// 3c. Blocks re-billing a month already Paid inside an earlier Gross voucher's included_months
const paidOverlap = resolveExplicitPendingMonths(
  "2026-12",
  ["2026-10", "2026-12"],
  [
    {
      voucher_no: "VCH-202611-001",
      billing_month: "2026-11",
      voucher_mode: "gross",
      payment_status: "Paid",
      balance_remaining: 0,
      included_months: ["2026-10", "2026-11"],
    },
  ],
  2500
);
assert.equal(paidOverlap.ok, false);
assert.match(paidOverlap.message, /already Paid/i);

// 3d. Cleanly consolidates existing unpaid Oct month_only (2500) + unbilled Nov (2500) into Dec (2500) = 5000 arrears
const cleanExplicit = resolveExplicitPendingMonths(
  "2026-12",
  ["2026-10", "2026-11", "2026-12"],
  [
    {
      voucher_no: "VCH-202610-001",
      billing_month: "2026-10",
      voucher_mode: "month_only",
      payment_status: "Unpaid",
      balance_remaining: 2500,
      included_months: ["2026-10"],
    },
  ],
  2500
);
assert.equal(cleanExplicit.ok, true);
assert.equal(cleanExplicit.previousArrears, 5000);
assert.deepEqual(cleanExplicit.includedMonths, ["2026-10", "2026-11", "2026-12"]);
assert.equal(cleanExplicit.breakdown.length, 2);
assert.equal(cleanExplicit.breakdown[0].voucher_no, "VCH-202610-001");
assert.equal(cleanExplicit.breakdown[1].voucher_no, null);

// 4. Deduplicated aggregate stats (summarizeVoucherStats)
// 4a. Open Gross voucher consolidating Oct (partial 1000 paid, 1500 bal) + Nov (unpaid 2500) + Dec (2500) = 6500 Gross
const openGrossStats = summarizeVoucherStats([
  {
    payment_status: "Partial",
    total_payable: 2500,
    amount_paid: 1000,
    balance_remaining: 1500,
    consolidated_into_voucher_no: "VCH-202612-001",
  },
  {
    payment_status: "Unpaid",
    total_payable: 2500,
    amount_paid: 0,
    balance_remaining: 2500,
    consolidated_into_voucher_no: "VCH-202612-001",
  },
  {
    payment_status: "Unpaid",
    total_payable: 6500,
    amount_paid: 0,
    balance_remaining: 6500,
    consolidated_into_voucher_no: null,
  },
]);
assert.equal(openGrossStats.totalBilled, 7500);
assert.equal(openGrossStats.totalCollected, 1000);
assert.equal(openGrossStats.totalPending, 6500);
assert.equal(openGrossStats.supersededCount, 2);
assert.equal(openGrossStats.unpaidCount, 1);

// 4b. After Gross voucher is Paid in full (6500), constituent vouchers marked Paid via gross settlement (no double count!)
const settledGrossStats = summarizeVoucherStats([
  {
    payment_status: "Paid",
    total_payable: 2500,
    total_payable_before_due: 2500,
    amount_paid: 1000,
    balance_remaining: 0,
    consolidated_into_voucher_no: "VCH-202612-001",
    settled_by_voucher_no: "VCH-202612-001",
  },
  {
    payment_status: "Paid",
    total_payable: 2500,
    total_payable_before_due: 2500,
    amount_paid: 0,
    balance_remaining: 0,
    consolidated_into_voucher_no: "VCH-202612-001",
    settled_by_voucher_no: "VCH-202612-001",
  },
  {
    payment_status: "Paid",
    total_payable: 6500,
    total_payable_before_due: 6500,
    amount_paid: 6500,
    balance_remaining: 0,
    consolidated_into_voucher_no: null,
  },
]);
assert.equal(settledGrossStats.totalBilled, 7500);
assert.equal(settledGrossStats.totalCollected, 7500);
assert.equal(settledGrossStats.totalPending, 0);
assert.equal(settledGrossStats.supersededCount, 2);
assert.equal(settledGrossStats.paidCount, 1);

console.log("ALL_VOUCHER_ACCOUNTING_INVARIANT_TESTS_PASSED");
