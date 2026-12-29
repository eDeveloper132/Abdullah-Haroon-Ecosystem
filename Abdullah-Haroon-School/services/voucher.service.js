import mongoose from "mongoose";
import { FeeVoucher, } from "../models/voucher.model.js";
import { Student } from "../models/student.model.js";
import { FeeStructure } from "../models/fee.model.js";
import { FeePayment } from "../models/payment.model.js";
import { findTrueMaxSuffix, getNextSequence, reserveSequenceBlock, } from "../models/counter.model.js";
import { recordAuditEvent } from "./audit.service.js";
import { escapeRegex, getKarachiDateTimeParts, isValidBillingMonth, normalizeGrNumber, parsePagination, } from "../utils/parsers.js";
/**
 * Helper: Execute a callback inside a MongoDB transaction when supported (replica set / Atlas),
 * gracefully falling back to direct execution on standalone local instances.
 */
async function runWithOptionalTransaction(work) {
    const session = await mongoose.startSession();
    try {
        let result;
        await session.withTransaction(async () => {
            result = await work(session);
        });
        return result;
    }
    catch (err) {
        const msg = String(err?.message || "");
        if (msg.includes("Transaction numbers are only allowed") ||
            msg.includes("replica set") ||
            err?.code === 20) {
            return await work(undefined);
        }
        throw err;
    }
    finally {
        await session.endSession();
    }
}
/**
 * Format current Asia/Karachi date to YYYY-MM
 */
export const getCurrentBillingMonth = () => {
    return getKarachiDateTimeParts().billingMonth;
};
export function parseVoucherMode(raw) {
    if (raw === undefined || raw === null || raw === "") {
        return "gross";
    }
    if (typeof raw === "string") {
        const cleaned = raw.trim().toLowerCase();
        if (cleaned === "month_only")
            return "month_only";
        if (cleaned === "gross")
            return "gross";
    }
    throw Object.assign(new Error('Invalid voucher_mode. Expected "month_only" or "gross".'), { statusCode: 400 });
}
/** @deprecated Use parseVoucherMode for strict validation */
export const normalizeVoucherMode = parseVoucherMode;
function getVoucherRemainingBalance(v) {
    if (v.payment_status !== "Unpaid" && v.payment_status !== "Partial") {
        return 0;
    }
    if (v.balance_remaining !== undefined && v.balance_remaining !== null) {
        return Math.max(0, Number(v.balance_remaining) || 0);
    }
    const total = v.total_payable ||
        (v.monthly_fee || v.base_fee || 0) +
            (v.previous_arrears || v.arrears_amount || 0);
    const paid = v.amount_paid || 0;
    return Math.max(0, total - paid);
}
/**
 * Computes accurate non-compounding prior arrears from a student's prior vouchers
 * sorted newest -> oldest (billing_month DESC):
 * - Skips any voucher already consolidated into a newer gross voucher.
 * - Accumulates consecutive `month_only` unpaid/partial vouchers without missing earlier pending months.
 * - Stops at the first active `gross` (or legacy carry-forward) voucher because it already rolls up earlier months.
 */
export function computeNonCompoundingArrears(priorVouchersDesc) {
    const breakdownDesc = [];
    const monthSet = new Set();
    let totalArrears = 0;
    for (const v of priorVouchersDesc) {
        // Already superseded/consolidated into another gross voucher — never double-count
        if (v.consolidated_into_voucher_no) {
            continue;
        }
        const isMonthOnly = v.voucher_mode === "month_only";
        const bal = getVoucherRemainingBalance(v);
        if (bal > 0) {
            totalArrears += bal;
            breakdownDesc.push({
                billing_month: v.billing_month,
                voucher_no: v.voucher_no || null,
                amount: bal,
            });
            if (Array.isArray(v.included_months) && v.included_months.length > 0) {
                for (const m of v.included_months)
                    monthSet.add(m);
            }
            else {
                monthSet.add(v.billing_month);
            }
        }
        // A gross/legacy voucher already consolidates all months prior to it, so stop walking
        if (!isMonthOnly) {
            break;
        }
    }
    const breakdown = breakdownDesc.reverse();
    const priorMonths = Array.from(monthSet).sort();
    return {
        totalArrears: Math.round(totalArrears * 100) / 100,
        breakdown,
        priorMonths,
    };
}
/**
 * Pure overlap-safe validator and calculator for explicit `pending_months` selection in Gross mode.
 * Prevents double-counting months already embedded in a prior Gross voucher's `included_months`
 * and prevents re-billing any Paid, Exempt, or superseded month.
 */
export function resolveExplicitPendingMonths(primaryMonth, rawSelectedMonths, existingStudentVouchers, lockedMonthlyFee) {
    const uniqueMonths = Array.from(new Set(rawSelectedMonths.map((m) => String(m || "").trim()).filter(Boolean))).sort();
    for (const m of uniqueMonths) {
        if (!isValidBillingMonth(m)) {
            return { ok: false, message: `Invalid pending month "${m}". Expected YYYY-MM.` };
        }
        if (m > primaryMonth) {
            return {
                ok: false,
                message: `Pending month "${m}" cannot be later than the primary billing month "${primaryMonth}".`,
            };
        }
    }
    const priorSelectedMonths = uniqueMonths.filter((m) => m < primaryMonth);
    if (priorSelectedMonths.length === 0) {
        return {
            ok: true,
            previousArrears: 0,
            breakdown: [],
            includedMonths: [primaryMonth],
        };
    }
    // Build active (non-superseded) coverage maps across ALL existing vouchers for this student
    const activeByBillingMonth = new Map();
    const paidOrExemptCoveredBy = new Map();
    const activeUnpaidCoveredBy = new Map();
    const supersededByBillingMonth = new Map();
    for (const v of existingStudentVouchers) {
        if (v.consolidated_into_voucher_no) {
            supersededByBillingMonth.set(v.billing_month, v.consolidated_into_voucher_no);
            continue;
        }
        activeByBillingMonth.set(v.billing_month, v);
        const monthsCovered = Array.isArray(v.included_months) && v.included_months.length > 0
            ? v.included_months
            : [v.billing_month];
        if (v.payment_status === "Paid" || v.payment_status === "Exempt") {
            for (const cm of monthsCovered) {
                paidOrExemptCoveredBy.set(cm, {
                    voucher_no: v.voucher_no || v.billing_month,
                    status: v.payment_status,
                });
            }
        }
        else if (v.payment_status === "Unpaid" || v.payment_status === "Partial") {
            for (const cm of monthsCovered) {
                activeUnpaidCoveredBy.set(cm, {
                    voucher_no: v.voucher_no || v.billing_month,
                    billing_month: v.billing_month,
                    included_months: monthsCovered,
                });
            }
        }
    }
    // Validate no selected month is Paid/Exempt, superseded, or overlapping with another voucher's included_months
    const includedMonthSet = new Set([primaryMonth]);
    const builtBreakdown = [];
    let sumArrears = 0;
    for (const m of priorSelectedMonths) {
        const paidHit = paidOrExemptCoveredBy.get(m);
        if (paidHit) {
            return {
                ok: false,
                message: `Month ${m} is already ${paidHit.status} (Voucher #${paidHit.voucher_no}) and cannot be billed again.`,
            };
        }
        const supersededTarget = supersededByBillingMonth.get(m);
        if (supersededTarget) {
            return {
                ok: false,
                message: `Month ${m} was already consolidated into Gross Voucher #${supersededTarget}. Select that Gross voucher's month instead of ${m}.`,
            };
        }
        const existingDoc = activeByBillingMonth.get(m);
        if (existingDoc) {
            const covered = Array.isArray(existingDoc.included_months) && existingDoc.included_months.length > 0
                ? existingDoc.included_months
                : [existingDoc.billing_month];
            // Check if any OTHER selected prior month is already inside this voucher's included_months
            const overlap = priorSelectedMonths.find((other) => other !== m && covered.includes(other));
            if (overlap) {
                return {
                    ok: false,
                    message: `Overlap detected: month ${overlap} is already included inside existing voucher #${existingDoc.voucher_no || m} (${m}). Deselect ${overlap} to avoid double-billing.`,
                };
            }
            const bal = getVoucherRemainingBalance(existingDoc);
            sumArrears += bal;
            builtBreakdown.push({
                billing_month: m,
                voucher_no: existingDoc.voucher_no || null,
                amount: bal,
            });
            for (const cm of covered)
                includedMonthSet.add(cm);
        }
        else {
            // Unbilled month — verify it isn't already embedded inside an existing unpaid Gross voucher!
            const embeddedOwner = activeUnpaidCoveredBy.get(m);
            if (embeddedOwner) {
                return {
                    ok: false,
                    message: `Month ${m} is already included inside existing unpaid Gross voucher #${embeddedOwner.voucher_no} (${embeddedOwner.billing_month}). Select ${embeddedOwner.billing_month} instead to avoid double-billing.`,
                };
            }
            sumArrears += lockedMonthlyFee;
            builtBreakdown.push({
                billing_month: m,
                voucher_no: null,
                amount: lockedMonthlyFee,
            });
            includedMonthSet.add(m);
        }
    }
    return {
        ok: true,
        previousArrears: Math.round(sumArrears * 100) / 100,
        breakdown: builtBreakdown,
        includedMonths: Array.from(includedMonthSet).sort(),
    };
}
/**
 * Pure deduplicated voucher statistics calculator (excludes superseded vouchers' rolled-over
 * balances so Gross vouchers and constituent source vouchers never double-count).
 */
export function summarizeVoucherStats(vouchers) {
    let totalVouchers = 0;
    let paidCount = 0;
    let partialCount = 0;
    let unpaidCount = 0;
    let exemptCount = 0;
    let supersededCount = 0;
    let totalBilled = 0;
    let totalCollected = 0;
    let totalPending = 0;
    for (const v of vouchers) {
        totalVouchers += 1;
        const isSuperseded = Boolean(v.consolidated_into_voucher_no);
        const isSettledViaGross = Boolean(v.settled_by_voucher_no);
        const payable = v.total_payable ?? v.total_payable_before_due ?? 0;
        const paid = Number(v.amount_paid || 0);
        if (isSuperseded) {
            supersededCount += 1;
            // Count only actual cash collected on this source voucher prior to consolidation
            totalBilled += paid;
            totalCollected += paid;
            continue;
        }
        if (v.payment_status === "Paid")
            paidCount += 1;
        else if (v.payment_status === "Partial")
            partialCount += 1;
        else if (v.payment_status === "Unpaid")
            unpaidCount += 1;
        else if (v.payment_status === "Exempt")
            exemptCount += 1;
        totalBilled += payable;
        if (paid > 0) {
            totalCollected += paid;
        }
        else if (v.payment_status === "Paid" && !isSettledViaGross) {
            totalCollected += (v.total_payable_before_due ?? payable) + (v.late_fee_applied ?? 0);
        }
        if (v.payment_status !== "Paid" && v.payment_status !== "Exempt") {
            const bal = v.balance_remaining !== undefined && v.balance_remaining !== null
                ? Math.max(0, v.balance_remaining)
                : Math.max(0, payable - paid);
            totalPending += bal;
        }
    }
    return {
        totalVouchers,
        paidCount,
        partialCount,
        unpaidCount,
        exemptCount,
        supersededCount,
        totalBilled: Math.round(totalBilled * 100) / 100,
        totalCollected: Math.round(totalCollected * 100) / 100,
        totalPending: Math.round(totalPending * 100) / 100,
    };
}
/**
 * Compute accurate carry-forward arrears for a single student across prior pending vouchers.
 */
async function getSingleStudentPendingArrears(grNumber, billingMonth) {
    const priorVouchers = await FeeVoucher.find({
        gr_number: grNumber,
        billing_month: { $lt: billingMonth },
    })
        .sort({ billing_month: -1 })
        .select("voucher_no billing_month voucher_mode payment_status balance_remaining monthly_fee base_fee previous_arrears arrears_amount total_payable amount_paid included_months consolidated_into_voucher_no")
        .lean();
    return computeNonCompoundingArrears(priorVouchers);
}
/**
 * Check if a student is permanently fee-exempt under the Orphanage rule.
 */
function isOrphanageStudent(student) {
    const t = (student.student_type || "").trim().toLowerCase();
    return (t === "orphanage" ||
        t === "orphan" ||
        t === "ashiana" ||
        t === "dar-ul-kafala" ||
        student.fee_exempt === true);
}
/**
 * One-Click Bulk Monthly Voucher Generation
 * - Strict YYYY-MM billing month validation
 * - Orphanage students excluded BEFORE reserving sequence numbers (zero sequence burn)
 * - Atomic counter block reservation (prevents races and #999 lexicographic sort crash)
 * - Non-compounding arrears carry-forward from ONLY the latest prior voucher (no N+1 queries)
 */
export const generateMonthlyVouchers = async (options = {}) => {
    const billingMonth = (options.billingMonth || getCurrentBillingMonth()).trim();
    if (!isValidBillingMonth(billingMonth)) {
        throw Object.assign(new Error("Invalid billingMonth format. Expected YYYY-MM."), { statusCode: 400 });
    }
    const voucherMode = parseVoucherMode(options.voucher_mode);
    const userId = options.userId || "SYSTEM-PORTAL";
    const operatorName = options.operatorName || "Portal Administrator";
    const [yearStr, monthStr] = billingMonth.split("-");
    const year = Number.parseInt(yearStr, 10);
    const monthIndex = Number.parseInt(monthStr, 10) - 1;
    const cleanYearMonth = `${yearStr}${monthStr}`;
    const [activeStudents, feeStructures, existingVouchersForMonth] = await Promise.all([
        Student.find({ status: { $regex: /^active$/i } })
            .sort({ class_name: 1, section: 1, gr_number: 1 })
            .lean(),
        FeeStructure.find().lean(),
        FeeVoucher.find({ billing_month: billingMonth })
            .select("gr_number")
            .lean(),
    ]);
    const feeMap = new Map();
    for (const fs of feeStructures) {
        feeMap.set(fs.class_name.trim().toLowerCase(), fs);
    }
    const existingGrSet = new Set(existingVouchersForMonth.map((v) => v.gr_number));
    let skippedCount = 0;
    let exemptCount = 0;
    const billableStudents = [];
    for (const student of activeStudents) {
        if (existingGrSet.has(student.gr_number)) {
            skippedCount++;
            continue;
        }
        if (isOrphanageStudent(student)) {
            exemptCount++;
            continue;
        }
        billableStudents.push(student);
    }
    if (billableStudents.length === 0) {
        return {
            billingMonth,
            voucherMode,
            totalActiveStudents: activeStudents.length,
            generatedCount: 0,
            skippedCount,
            exemptCount,
            regularCount: 0,
            totalBilledAmount: 0,
        };
    }
    // Only load prior pending vouchers when generating in "gross" mode
    const arrearsMap = new Map();
    if (voucherMode === "gross") {
        const billableGrs = billableStudents.map((s) => s.gr_number);
        const priorDocs = await FeeVoucher.find({
            gr_number: { $in: billableGrs },
            billing_month: { $lt: billingMonth },
        })
            .sort({ gr_number: 1, billing_month: -1 })
            .select("gr_number voucher_no billing_month voucher_mode payment_status balance_remaining monthly_fee base_fee previous_arrears arrears_amount total_payable amount_paid included_months consolidated_into_voucher_no")
            .lean();
        const grouped = new Map();
        for (const doc of priorDocs) {
            const arr = grouped.get(doc.gr_number) || [];
            arr.push(doc);
            grouped.set(doc.gr_number, arr);
        }
        for (const [gr, list] of grouped.entries()) {
            arrearsMap.set(gr, computeNonCompoundingArrears(list));
        }
    }
    // Atomically reserve exact contiguous sequence block (zero gaps, zero race, safe past #999)
    const counterKey = `VCH-${cleanYearMonth}`;
    const existingMax = await findTrueMaxSuffix(FeeVoucher, "voucher_no", new RegExp(`^VCH-${cleanYearMonth}-`));
    const startSeq = await reserveSequenceBlock(counterKey, billableStudents.length, existingMax);
    const now = new Date();
    let totalBilledAmount = 0;
    const docsToInsert = [];
    for (let i = 0; i < billableStudents.length; i += 1) {
        const student = billableStudents[i];
        const seqNum = startSeq + i;
        const voucher_no = `VCH-${cleanYearMonth}-${String(seqNum).padStart(3, "0")}`;
        const classKey = (student.class_name || "").trim().toLowerCase();
        const classFee = feeMap.get(classKey);
        let monthly_fee = Number(student.monthly_fee) || 0;
        if (monthly_fee <= 0) {
            monthly_fee = Number(classFee?.monthly_tuition_fee) || 0;
        }
        const due_day_of_month = Math.min(28, Math.max(1, Number(options.dueDayOverride || classFee?.due_day_of_month || 10)));
        const issue_date = new Date(Date.UTC(year, monthIndex, 1));
        const due_date = new Date(Date.UTC(year, monthIndex, due_day_of_month));
        const arrearsInfo = voucherMode === "gross"
            ? arrearsMap.get(student.gr_number) || {
                totalArrears: 0,
                breakdown: [],
                priorMonths: [],
            }
            : { totalArrears: 0, breakdown: [], priorMonths: [] };
        const previous_arrears = arrearsInfo.totalArrears;
        const included_months = Array.from(new Set([...arrearsInfo.priorMonths, billingMonth])).sort();
        const total_payable = monthly_fee + previous_arrears;
        totalBilledAmount += total_payable;
        docsToInsert.push({
            voucher_no,
            gr_number: student.gr_number,
            student_name: student.student_name,
            father_name: student.father_name,
            class_name: student.class_name,
            section: student.section || "",
            student_type: "Regular",
            billing_month: billingMonth,
            voucher_mode: voucherMode,
            included_months,
            arrears_breakdown: arrearsInfo.breakdown,
            issue_date,
            due_date,
            due_day_of_month,
            monthly_fee,
            previous_arrears,
            total_payable,
            amount_paid: 0,
            balance_remaining: total_payable,
            payment_status: "Unpaid",
            is_reversed: false,
            base_fee: monthly_fee,
            arrears_amount: previous_arrears,
            late_fee_amount: 0,
            late_fee_applied: 0,
            total_payable_before_due: total_payable,
            total_payable_after_due: total_payable,
            audit_logs: [
                {
                    timestamp: now,
                    user_id: userId,
                    action: "VOUCHER_GENERATED",
                    note: `${voucherMode === "month_only" ? "Specified month only" : "Gross consolidated"} billing for ${billingMonth} (months: ${included_months.join(", ")}). Monthly Fee: PKR ${monthly_fee}. Previous Arrears: PKR ${previous_arrears}. Total Payable: PKR ${total_payable}.`,
                },
            ],
        });
    }
    let generatedCount = 0;
    let insertedDocs = [];
    try {
        insertedDocs = await FeeVoucher.insertMany(docsToInsert, { ordered: false });
        generatedCount = insertedDocs.length;
    }
    catch (err) {
        if (err?.insertedDocs && Array.isArray(err.insertedDocs)) {
            insertedDocs = err.insertedDocs;
            generatedCount = insertedDocs.length;
        }
        else {
            throw err;
        }
    }
    // Immediately lock/supersede constituent prior vouchers rolled into newly created Gross vouchers
    // so source vouchers cannot be independently collected alongside the open Gross voucher.
    if (voucherMode === "gross" && insertedDocs.length > 0) {
        const bulkLockOps = [];
        for (const grossDoc of insertedDocs) {
            const breakdown = Array.isArray(grossDoc.arrears_breakdown)
                ? grossDoc.arrears_breakdown
                : [];
            for (const item of breakdown) {
                if (!item?.voucher_no)
                    continue;
                bulkLockOps.push({
                    updateOne: {
                        filter: {
                            voucher_no: item.voucher_no,
                            gr_number: grossDoc.gr_number,
                            consolidated_into_voucher_no: null,
                            payment_status: { $in: ["Unpaid", "Partial"] },
                        },
                        update: {
                            $set: { consolidated_into_voucher_no: grossDoc.voucher_no },
                            $push: {
                                audit_logs: {
                                    timestamp: now,
                                    user_id: userId,
                                    action: "CONSOLIDATED_INTO_GROSS_VOUCHER",
                                    note: `Locked and rolled into Gross Voucher ${grossDoc.voucher_no} (${grossDoc.billing_month}) by ${operatorName}. Collect against ${grossDoc.voucher_no}.`,
                                },
                            },
                        },
                    },
                });
            }
        }
        if (bulkLockOps.length > 0) {
            await FeeVoucher.bulkWrite(bulkLockOps, { ordered: false });
        }
    }
    if (generatedCount > 0) {
        await recordAuditEvent({
            action: "BATCH_VOUCHERS_GENERATED",
            action_category: "Billing",
            entity_type: "FeeVoucher",
            entity_id: `VCH-${cleanYearMonth}`,
            amount: totalBilledAmount,
            operator_name: operatorName,
            operator_id: userId,
            description: `Monthly billing (${voucherMode === "month_only" ? "Month Only" : "Gross"}): ${generatedCount} vouchers generated for ${billingMonth}. Total billed: PKR ${totalBilledAmount} (${exemptCount} exempt, ${skippedCount} skipped).`,
            severity: "Success",
            details: {
                billingMonth,
                voucherMode,
                generatedCount,
                skippedCount,
                exemptCount,
                regularCount: generatedCount,
                totalBilledAmount,
            },
        });
    }
    return {
        billingMonth,
        voucherMode,
        totalActiveStudents: activeStudents.length,
        generatedCount,
        skippedCount,
        exemptCount,
        regularCount: generatedCount,
        totalBilledAmount,
    };
};
/**
 * Fee Collection & Digital Receipt Generation (REC-YYYYMM-XXX)
 * - Strict positive & non-overpayment validation
 * - Live Orphanage student check
 * - Atomic counter allocation (safe past #999 & concurrent requests)
 * - Canonical Asia/Karachi server timestamp (never trusts client clock)
 * - Transactional FeePayment + FeeVoucher persistence + awaited audit log
 */
export const collectFee = async (voucher_no_or_gr, options = {}) => {
    const operatorId = options.operatorId || "SYSTEM-PORTAL";
    const operatorName = options.operatorName || "Portal Administrator";
    const target = String(voucher_no_or_gr || "").trim();
    if (!target) {
        return { success: false, message: "Voucher number or GR number is required." };
    }
    // Reject invalid explicit payment_amount immediately (never silently charge full balance)
    if (options.payment_amount !== undefined && options.payment_amount !== null) {
        const parsedAmt = Number(options.payment_amount);
        if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
            return {
                success: false,
                message: "Payment amount must be a valid number greater than 0.",
            };
        }
    }
    const now = new Date();
    const { dateStr: payment_date, timeStr: payment_time, yearMonth: cleanYearMonth } = getKarachiDateTimeParts(now);
    // Search by voucher_no or by normalized gr_number (most recent unpaid/partial)
    let voucher = await FeeVoucher.findOne({ voucher_no: target });
    if (!voucher) {
        const normalizedGr = normalizeGrNumber(target);
        const grQuery = {
            gr_number: { $in: [target, normalizedGr] },
            payment_status: { $in: ["Unpaid", "Partial"] },
        };
        if (options.billingMonth && isValidBillingMonth(options.billingMonth)) {
            grQuery.billing_month = options.billingMonth;
        }
        voucher = await FeeVoucher.findOne(grQuery).sort({ billing_month: -1 });
    }
    if (!voucher) {
        return {
            success: false,
            message: `No active unpaid/partial voucher found for "${target}".`,
        };
    }
    if (voucher.payment_status === "Paid") {
        return {
            success: false,
            message: `Voucher ${voucher.voucher_no} is already fully paid. Receipt: ${voucher.receipt_no}`,
            voucher,
        };
    }
    if (voucher.payment_status === "Exempt") {
        return {
            success: false,
            message: `Voucher ${voucher.voucher_no} is flagged as Exempt (Orphanage Student). No fee payment is required.`,
            voucher,
        };
    }
    // Prevent duplicate collection on constituent vouchers already consolidated into a Gross voucher
    if (voucher.consolidated_into_voucher_no) {
        return {
            success: false,
            message: `Voucher ${voucher.voucher_no} has been consolidated into Gross Voucher ${voucher.consolidated_into_voucher_no}. Collect payment against ${voucher.consolidated_into_voucher_no} instead.`,
            voucher,
        };
    }
    // Verify live student record is not reclassified as Orphanage
    const studentRecord = await Student.findOne({ gr_number: voucher.gr_number })
        .select("student_type fee_exempt")
        .lean();
    if (studentRecord && isOrphanageStudent(studentRecord)) {
        return {
            success: false,
            message: `Student ${voucher.student_name} (${voucher.gr_number}) is an Orphanage (fee-exempt) student. Fee collection is prohibited.`,
            voucher,
        };
    }
    const totalPayable = voucher.total_payable ||
        voucher.total_payable_before_due ||
        (voucher.monthly_fee || voucher.base_fee || 0) +
            (voucher.previous_arrears || voucher.arrears_amount || 0);
    const currentPaid = voucher.amount_paid || 0;
    const currentBalance = voucher.balance_remaining !== undefined && voucher.balance_remaining !== null
        ? voucher.balance_remaining
        : Math.max(0, totalPayable - currentPaid);
    if (currentBalance <= 0) {
        return {
            success: false,
            message: `Voucher ${voucher.voucher_no} has zero remaining balance.`,
            voucher,
        };
    }
    const amount_received = options.payment_amount !== undefined && options.payment_amount !== null
        ? Math.round(Number(options.payment_amount) * 100) / 100
        : currentBalance;
    if (amount_received > currentBalance) {
        return {
            success: false,
            message: `Payment amount (PKR ${amount_received}) exceeds remaining balance (PKR ${currentBalance}). Overpayment is not permitted.`,
            voucher,
        };
    }
    // Atomic REC-YYYYMM-XXX generation (safe past #999 and under concurrency)
    const recRegex = new RegExp(`^REC-${cleanYearMonth}-`);
    const [maxPaySeq, maxVchSeq] = await Promise.all([
        findTrueMaxSuffix(FeePayment, "receipt_no", recRegex),
        findTrueMaxSuffix(FeeVoucher, "receipt_no", recRegex),
    ]);
    const nextReceiptSeq = await getNextSequence(`REC-${cleanYearMonth}`, Math.max(maxPaySeq, maxVchSeq));
    const receipt_no = `REC-${cleanYearMonth}-${String(nextReceiptSeq).padStart(3, "0")}`;
    const allowedMethods = new Set(["Cash", "Bank", "Online"]);
    const paymentMethod = options.payment_method && allowedMethods.has(options.payment_method)
        ? options.payment_method
        : "Cash";
    const newAmountPaid = Math.round((currentPaid + amount_received) * 100) / 100;
    const newBalanceRemaining = Math.max(0, Math.round((totalPayable - newAmountPaid) * 100) / 100);
    const newStatus = newBalanceRemaining === 0 ? "Paid" : "Partial";
    const updatedVoucher = await runWithOptionalTransaction(async (session) => {
        const paymentRecord = new FeePayment({
            receipt_no,
            voucher_no: voucher.voucher_no,
            billing_month: voucher.billing_month,
            gr_number: voucher.gr_number,
            student_name: voucher.student_name,
            class_name: voucher.class_name,
            amount_received,
            payment_date,
            payment_time,
            recorded_by_name: operatorName,
            recorded_by_user_id: operatorId,
            payment_method: paymentMethod,
            status: "Completed",
            notes: String(options.notes || "").trim().slice(0, 500),
        });
        await paymentRecord.save(session ? { session } : undefined);
        // Optimistic concurrency guard: ensure voucher balance hasn't been modified concurrently
        const updated = await FeeVoucher.findOneAndUpdate({
            _id: voucher._id,
            payment_status: { $in: ["Unpaid", "Partial"] },
            amount_paid: currentPaid,
        }, {
            $set: {
                amount_paid: newAmountPaid,
                balance_remaining: newBalanceRemaining,
                payment_status: newStatus,
                receipt_no,
                payment_date: now,
                payment_time,
                recorded_by_name: operatorName,
                recorded_by_user_id: operatorId,
                paid_date: now,
                collected_by: operatorName,
                late_fee_applied: 0,
            },
            $push: {
                audit_logs: {
                    timestamp: now,
                    user_id: operatorId,
                    action: "FEE_COLLECTED",
                    note: `Amount PKR ${amount_received} received by ${operatorName} (${operatorId}). Status: ${newStatus}. Balance Remaining: PKR ${newBalanceRemaining}. Receipt: ${receipt_no}.`,
                },
            },
        }, { new: true, ...(session ? { session } : {}) });
        if (!updated) {
            throw Object.assign(new Error("Concurrent payment conflict detected. Please refresh and retry."), { statusCode: 409 });
        }
        // When a Gross voucher is paid in full, mark any consolidated prior unpaid vouchers as settled
        // so the same earlier pending months cannot be double-collected later.
        if (newStatus === "Paid" &&
            updated.voucher_mode !== "month_only" &&
            Array.isArray(updated.arrears_breakdown) &&
            updated.arrears_breakdown.length > 0) {
            for (const item of updated.arrears_breakdown) {
                if (!item?.voucher_no)
                    continue;
                const priorQuery = FeeVoucher.findOne({
                    voucher_no: item.voucher_no,
                    gr_number: updated.gr_number,
                    payment_status: { $in: ["Unpaid", "Partial"] },
                });
                if (session)
                    priorQuery.session(session);
                const priorDoc = await priorQuery;
                if (priorDoc) {
                    const prevBal = getVoucherRemainingBalance(priorDoc);
                    priorDoc.pre_settlement_balance = prevBal;
                    priorDoc.settled_by_voucher_no = updated.voucher_no;
                    priorDoc.payment_status = "Paid";
                    priorDoc.balance_remaining = 0;
                    priorDoc.receipt_no = receipt_no;
                    priorDoc.payment_date = now;
                    priorDoc.payment_time = payment_time;
                    priorDoc.paid_date = now;
                    priorDoc.recorded_by_name = operatorName;
                    priorDoc.recorded_by_user_id = operatorId;
                    priorDoc.collected_by = operatorName;
                    priorDoc.audit_logs.push({
                        timestamp: now,
                        user_id: operatorId,
                        action: "SETTLED_VIA_GROSS_VOUCHER",
                        note: `Settled as part of gross voucher ${updated.voucher_no} (Receipt ${receipt_no}) by ${operatorName}. Previous balance: PKR ${prevBal}.`,
                    });
                    await priorDoc.save(session ? { session } : undefined);
                }
            }
        }
        return updated;
    });
    await recordAuditEvent({
        action: "FEE_COLLECTION",
        action_category: "Financial",
        entity_type: "FeePayment",
        entity_id: receipt_no,
        student_gr: updatedVoucher.gr_number,
        student_name: updatedVoucher.student_name,
        class_name: updatedVoucher.class_name,
        amount: amount_received,
        operator_name: operatorName,
        operator_id: operatorId,
        description: `Payment of PKR ${amount_received} collected for Voucher #${updatedVoucher.voucher_no} (Receipt #${receipt_no}) by ${operatorName}.`,
        severity: "Success",
        details: {
            voucher_no: updatedVoucher.voucher_no,
            receipt_no,
            amount_paid: amount_received,
            payment_status: newStatus,
            balance_remaining: newBalanceRemaining,
        },
    });
    return {
        success: true,
        message: `Payment of PKR ${amount_received} recorded for ${updatedVoucher.student_name} (${updatedVoucher.gr_number}). Status: ${newStatus}. Receipt #${receipt_no} issued by ${operatorName}.`,
        voucher: updatedVoucher,
        receipt_no,
        amount_paid: amount_received,
        balance_remaining: newBalanceRemaining,
        payment_status: newStatus,
        payment_date,
        payment_time,
        recorded_by_name: operatorName,
        recorded_by_user_id: operatorId,
        late_fee_applied: 0,
    };
};
/**
 * Fetch vouchers with filtering and pagination
 */
export const fetchVouchers = async (params = {}) => {
    const query = {};
    if (params.billingMonth) {
        query.billing_month = params.billingMonth;
    }
    if (params.class_name && params.class_name !== "All") {
        query.class_name = {
            $regex: `^${escapeRegex(params.class_name.trim())}$`,
            $options: "i",
        };
    }
    if (params.section && params.section !== "All") {
        query.section = {
            $regex: `^${escapeRegex(params.section.trim())}$`,
            $options: "i",
        };
    }
    if (params.status && params.status !== "All") {
        if (params.status === "Pending" || params.status === "Unpaid") {
            query.payment_status = { $in: ["Unpaid", "Partial"] };
        }
        else {
            query.payment_status = params.status;
        }
    }
    if (params.q && params.q.trim()) {
        const safeQ = escapeRegex(params.q.trim());
        query.$or = [
            { voucher_no: { $regex: safeQ, $options: "i" } },
            { receipt_no: { $regex: safeQ, $options: "i" } },
            { gr_number: { $regex: safeQ, $options: "i" } },
            { student_name: { $regex: safeQ, $options: "i" } },
            { father_name: { $regex: safeQ, $options: "i" } },
        ];
    }
    // Allow up to 1000 per page for authorized bulk-print exports
    const { page, limit, skip } = parsePagination(params.page, params.limit, 50, 1000);
    const [data, total] = await Promise.all([
        FeeVoucher.find(query)
            .sort({ class_name: 1, section: 1, gr_number: 1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        FeeVoucher.countDocuments(query),
    ]);
    return {
        data,
        total,
        page,
        totalPages: Math.ceil(total / limit) || 1,
        count: data.length,
    };
};
/**
 * Aggregate voucher statistics for a billing month in a single $group pipeline
 */
export const computeVoucherStats = async (billingMonth) => {
    const match = {};
    if (billingMonth)
        match.billing_month = billingMonth;
    const docs = await FeeVoucher.find(match)
        .select("payment_status total_payable total_payable_before_due amount_paid balance_remaining late_fee_applied consolidated_into_voucher_no settled_by_voucher_no")
        .lean();
    return summarizeVoucherStats(docs);
};
/**
 * Delete an UNPAID voucher by MongoDB ID or Voucher Number.
 * Paid or Partial vouchers cannot be hard-deleted (must reverse payment first).
 */
export const deleteVoucherById = async (idOrVoucherNo, operator) => {
    const trimmed = String(idOrVoucherNo || "").trim();
    let existing = null;
    if (/^[0-9a-fA-F]{24}$/.test(trimmed)) {
        existing = await FeeVoucher.findById(trimmed);
    }
    if (!existing) {
        existing = await FeeVoucher.findOne({ voucher_no: trimmed });
    }
    if (!existing) {
        return {
            success: false,
            statusCode: 404,
            message: `Fee voucher with identifier "${trimmed}" not found.`,
            data: null,
        };
    }
    if (existing.payment_status === "Paid" ||
        existing.payment_status === "Partial" ||
        (existing.amount_paid && existing.amount_paid > 0)) {
        return {
            success: false,
            statusCode: 409,
            message: `Cannot delete ${existing.payment_status} voucher #${existing.voucher_no}. Reverse its payment first to preserve financial integrity.`,
            data: null,
        };
    }
    if (existing.consolidated_into_voucher_no) {
        return {
            success: false,
            statusCode: 409,
            message: `Cannot delete voucher #${existing.voucher_no} because it is consolidated inside Gross Voucher #${existing.consolidated_into_voucher_no}. Delete #${existing.consolidated_into_voucher_no} first.`,
            data: null,
        };
    }
    await runWithOptionalTransaction(async (session) => {
        await FeeVoucher.deleteOne({ _id: existing._id }, session ? { session } : undefined);
        // Release any constituent prior vouchers locked by this Gross voucher
        await FeeVoucher.updateMany({
            consolidated_into_voucher_no: existing.voucher_no,
            gr_number: existing.gr_number,
        }, {
            $set: { consolidated_into_voucher_no: null },
            $push: {
                audit_logs: {
                    timestamp: new Date(),
                    user_id: operator?.id || "SYSTEM-PORTAL",
                    action: "GROSS_CONSOLIDATION_RELEASED",
                    note: `Unlocked because Gross Voucher ${existing.voucher_no} was deleted by ${operator?.name || "Portal Administrator"}.`,
                },
            },
        }, session ? { session } : undefined);
    });
    await recordAuditEvent({
        action: "VOUCHER_DELETED",
        action_category: "Billing",
        entity_type: "FeeVoucher",
        entity_id: existing.voucher_no,
        student_gr: existing.gr_number,
        student_name: existing.student_name,
        class_name: existing.class_name,
        amount: existing.total_payable || existing.monthly_fee || 0,
        operator_name: operator?.name || "Portal Administrator",
        operator_id: operator?.id || "SYSTEM-PORTAL",
        description: `Unpaid billing voucher #${existing.voucher_no} deleted for ${existing.student_name} (GR #${existing.gr_number}).`,
        severity: "Warning",
        details: {
            voucher_no: existing.voucher_no,
            billing_month: existing.billing_month,
        },
    });
    return {
        success: true,
        message: `Voucher #${existing.voucher_no} for ${existing.student_name} (${existing.gr_number}) successfully deleted.`,
        data: existing,
    };
};
/**
 * Bulk delete UNPAID vouchers by array of IDs or Voucher Numbers.
 * Automatically refuses to delete Paid/Partial vouchers.
 */
export const batchDeleteVouchers = async (idsOrVoucherNos, operator) => {
    if (!Array.isArray(idsOrVoucherNos) || idsOrVoucherNos.length === 0) {
        return {
            success: false,
            deletedCount: 0,
            message: "No voucher IDs provided for batch deletion.",
        };
    }
    const sanitized = idsOrVoucherNos
        .map((v) => String(v || "").trim())
        .filter(Boolean);
    const objectIds = sanitized.filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
    const targetFilter = {
        $or: [{ _id: { $in: objectIds } }, { voucher_no: { $in: sanitized } }],
    };
    const paidProtectedCount = await FeeVoucher.countDocuments({
        ...targetFilter,
        $or: [
            { payment_status: { $in: ["Paid", "Partial"] } },
            { amount_paid: { $gt: 0 } },
            { consolidated_into_voucher_no: { $nin: [null, ""] } },
        ],
    });
    const deletableDocs = await FeeVoucher.find({
        $and: [
            targetFilter,
            { payment_status: { $nin: ["Paid", "Partial"] } },
            { $or: [{ amount_paid: 0 }, { amount_paid: { $exists: false } }] },
            {
                $or: [
                    { consolidated_into_voucher_no: null },
                    { consolidated_into_voucher_no: "" },
                    { consolidated_into_voucher_no: { $exists: false } },
                ],
            },
        ],
    })
        .select("_id voucher_no")
        .lean();
    const deletableIds = deletableDocs.map((d) => d._id);
    const deletedVoucherNos = deletableDocs.map((d) => d.voucher_no);
    const result = deletableIds.length > 0
        ? await runWithOptionalTransaction(async (session) => {
            const del = await FeeVoucher.deleteMany({ _id: { $in: deletableIds } }, session ? { session } : undefined);
            await FeeVoucher.updateMany({ consolidated_into_voucher_no: { $in: deletedVoucherNos } }, {
                $set: { consolidated_into_voucher_no: null },
                $push: {
                    audit_logs: {
                        timestamp: new Date(),
                        user_id: operator?.id || "SYSTEM-PORTAL",
                        action: "GROSS_CONSOLIDATION_RELEASED",
                        note: `Unlocked because consolidating Gross Voucher was batch-deleted by ${operator?.name || "Portal Administrator"}.`,
                    },
                },
            }, session ? { session } : undefined);
            return del;
        })
        : { deletedCount: 0 };
    if (result.deletedCount && result.deletedCount > 0) {
        await recordAuditEvent({
            action: "VOUCHER_BATCH_DELETED",
            action_category: "Billing",
            entity_type: "FeeVoucher",
            entity_id: `BATCH-VCH-DEL-${Date.now()}`,
            operator_name: operator?.name || "Portal Administrator",
            operator_id: operator?.id || "SYSTEM-PORTAL",
            description: `Bulk deletion: ${result.deletedCount} unpaid billing voucher(s) removed (${paidProtectedCount} paid/partial protected).`,
            severity: "Critical",
            details: {
                deletedCount: result.deletedCount,
                paidProtectedCount,
            },
        });
    }
    const note = paidProtectedCount > 0
        ? ` ${paidProtectedCount} paid/partial voucher(s) were protected and skipped (reverse payment first).`
        : "";
    return {
        success: true,
        deletedCount: result.deletedCount || 0,
        protectedCount: paidProtectedCount,
        message: `Successfully deleted ${result.deletedCount || 0} unpaid fee voucher(s).${note}`,
    };
};
/**
 * Reverse a fee collection (Cashier Refund / Reversal)
 * - Supports reversing both Paid and Partial vouchers
 * - Atomically marks linked FeePayment records as Reversed and resets voucher balances
 * - Returns { success: true, message, voucher }
 */
export const reverseFeeCollection = async (target, options = {}) => {
    const cleanTarget = String(target || "").trim();
    const operatorId = options.operatorId || "SYSTEM-PORTAL";
    const operatorName = options.operatorName || "Portal Administrator";
    const reason = String(options.reason || "").trim() ||
        "Payment reversed by cashier/administrator";
    const voucher = await FeeVoucher.findOne({
        $or: [
            { voucher_no: cleanTarget },
            { receipt_no: cleanTarget },
            ...(/^[0-9a-fA-F]{24}$/.test(cleanTarget) ? [{ _id: cleanTarget }] : []),
        ],
    });
    if (!voucher) {
        return {
            success: false,
            message: `No voucher found matching identifier "${cleanTarget}".`,
        };
    }
    if (voucher.payment_status !== "Paid" && voucher.payment_status !== "Partial") {
        return {
            success: false,
            message: `Voucher ${voucher.voucher_no} is currently "${voucher.payment_status}". Only Paid or Partial vouchers can be reversed.`,
        };
    }
    const previousReceipt = voucher.receipt_no || "N/A";
    const reversedAmount = voucher.amount_paid || voucher.total_payable || voucher.total_payable_before_due || 0;
    const fullPayable = voucher.total_payable ||
        voucher.total_payable_before_due ||
        (voucher.monthly_fee || voucher.base_fee || 0) +
            (voucher.previous_arrears || voucher.arrears_amount || 0);
    const now = new Date();
    const updatedVoucher = await runWithOptionalTransaction(async (session) => {
        // 1. Mark all non-reversed FeePayment receipts for this voucher as Reversed
        await FeePayment.updateMany({
            voucher_no: voucher.voucher_no,
            status: { $ne: "Reversed" },
        }, {
            $set: {
                status: "Reversed",
                reversed_at: now,
                reversal_reason: reason,
            },
        }, session ? { session } : undefined);
        // 2. Reset voucher cleanly so it can be re-collected accurately
        voucher.payment_status = "Unpaid";
        voucher.amount_paid = 0;
        voucher.balance_remaining = fullPayable;
        voucher.receipt_no = null;
        voucher.payment_date = null;
        voucher.payment_time = null;
        voucher.paid_date = null;
        voucher.recorded_by_name = null;
        voucher.recorded_by_user_id = null;
        voucher.collected_by = null;
        voucher.late_fee_applied = 0;
        voucher.is_reversed = true;
        voucher.audit_logs.push({
            timestamp: now,
            user_id: operatorId,
            action: "FEE_COLLECTION_REVERSED",
            note: `Collection of PKR ${reversedAmount} reversed for receipt ${previousReceipt} by ${operatorName} (${operatorId}). Reason: ${reason}.`,
        });
        await voucher.save(session ? { session } : undefined);
        // Restore any prior pending vouchers that were settled as part of this gross voucher
        const settledPriorsQuery = FeeVoucher.find({
            settled_by_voucher_no: voucher.voucher_no,
            gr_number: voucher.gr_number,
        });
        if (session)
            settledPriorsQuery.session(session);
        const settledPriors = await settledPriorsQuery;
        for (const prior of settledPriors) {
            const restoredBal = prior.pre_settlement_balance !== null &&
                prior.pre_settlement_balance !== undefined
                ? Math.max(0, prior.pre_settlement_balance)
                : Math.max(0, (prior.total_payable || prior.monthly_fee || 0) - (prior.amount_paid || 0));
            prior.payment_status = (prior.amount_paid || 0) > 0 ? "Partial" : "Unpaid";
            prior.balance_remaining = restoredBal;
            prior.settled_by_voucher_no = null;
            prior.pre_settlement_balance = null;
            prior.receipt_no = null;
            prior.payment_date = null;
            prior.payment_time = null;
            prior.paid_date = null;
            prior.audit_logs.push({
                timestamp: now,
                user_id: operatorId,
                action: "GROSS_SETTLEMENT_REVERSED",
                note: `Restored balance PKR ${restoredBal} because gross voucher ${voucher.voucher_no} payment was reversed by ${operatorName}.`,
            });
            await prior.save(session ? { session } : undefined);
        }
        return voucher;
    });
    await recordAuditEvent({
        action: "PAYMENT_REVERSAL",
        action_category: "Financial",
        entity_type: "FeeVoucher",
        entity_id: updatedVoucher.voucher_no,
        student_gr: updatedVoucher.gr_number,
        student_name: updatedVoucher.student_name,
        class_name: updatedVoucher.class_name,
        amount: reversedAmount,
        operator_name: operatorName,
        operator_id: operatorId,
        description: `Payment of PKR ${reversedAmount} for Voucher #${updatedVoucher.voucher_no} (Receipt #${previousReceipt}) was reversed by ${operatorName}. Reason: ${reason}`,
        severity: "Warning",
        details: {
            voucher_no: updatedVoucher.voucher_no,
            receipt_no: previousReceipt,
            reversed_amount: reversedAmount,
            reversal_reason: reason,
        },
    });
    return {
        success: true,
        message: `Payment for Voucher #${updatedVoucher.voucher_no} (PKR ${reversedAmount}) successfully reversed.`,
        voucher: updatedVoucher,
    };
};
/**
 * Create a single manual fee voucher for a student
 * - Enforces strict YYYY-MM validation, Orphanage & Left exclusions BEFORE counter allocation
 * - Enforces No Discounts Policy (always derives fee from Student or Class FeeStructure)
 * - Carries forward accurate non-compounding previous arrears
 */
export const createSingleVoucher = async (payload) => {
    const rawGr = String(payload.gr_number || "").trim();
    const normalizedGr = normalizeGrNumber(rawGr);
    const billingMonth = String(payload.billing_month || "").trim();
    const voucherMode = parseVoucherMode(payload.voucher_mode);
    if (!rawGr) {
        return { success: false, message: "GR Number is required." };
    }
    if (!isValidBillingMonth(billingMonth)) {
        return {
            success: false,
            message: "Invalid billing_month format. Expected YYYY-MM.",
        };
    }
    const student = await Student.findOne({
        gr_number: { $in: [rawGr, normalizedGr] },
    });
    if (!student) {
        return {
            success: false,
            message: `Student with GR #${rawGr} not found.`,
        };
    }
    // Enforce Orphanage & Left checks BEFORE reserving a sequence number
    if (isOrphanageStudent(student)) {
        return {
            success: false,
            message: `Orphanage student ${student.student_name} is permanently fee-exempt. Monthly fee vouchers are strictly not generated for Orphanage students.`,
        };
    }
    if (student.status && student.status.toLowerCase() === "left") {
        return {
            success: false,
            message: `Student ${student.student_name} (GR #${student.gr_number}) is currently marked as Left. Please reactivate student before generating a fee voucher.`,
        };
    }
    const existing = await FeeVoucher.findOne({
        gr_number: student.gr_number,
        billing_month: billingMonth,
    });
    if (existing) {
        return {
            success: false,
            message: `Voucher #${existing.voucher_no} already exists for ${student.student_name} (${student.gr_number}) in billing cycle ${billingMonth}.`,
        };
    }
    // Strictly enforce No Discounts Policy: derive fee from student record or class fee structure
    let monthly_fee = Number(student.monthly_fee) || 0;
    let dueDay = 10;
    const classFee = await FeeStructure.findOne({
        class_name: {
            $regex: `^${escapeRegex(student.class_name.trim())}$`,
            $options: "i",
        },
    }).lean();
    if (monthly_fee <= 0 && classFee) {
        monthly_fee = Number(classFee.monthly_tuition_fee) || 0;
    }
    if (classFee?.due_day_of_month) {
        dueDay = Math.min(28, Math.max(1, Number(classFee.due_day_of_month)));
    }
    let previous_arrears = 0;
    let arrears_breakdown = [];
    let included_months = [billingMonth];
    if (voucherMode === "gross") {
        const rawPendingMonths = Array.isArray(payload.pending_months)
            ? payload.pending_months
                .map((m) => String(m || "").trim())
                .filter(Boolean)
            : [];
        if (rawPendingMonths.length > 0) {
            const allExistingForStudent = await FeeVoucher.find({
                gr_number: student.gr_number,
            })
                .select("voucher_no billing_month voucher_mode payment_status balance_remaining monthly_fee base_fee previous_arrears arrears_amount total_payable amount_paid included_months consolidated_into_voucher_no")
                .lean();
            const resolved = resolveExplicitPendingMonths(billingMonth, rawPendingMonths, allExistingForStudent, monthly_fee);
            if (!resolved.ok) {
                return { success: false, message: resolved.message };
            }
            previous_arrears = resolved.previousArrears;
            arrears_breakdown = resolved.breakdown;
            included_months = resolved.includedMonths;
        }
        else {
            const pendingInfo = await getSingleStudentPendingArrears(student.gr_number, billingMonth);
            previous_arrears = pendingInfo.totalArrears;
            arrears_breakdown = pendingInfo.breakdown;
            included_months = Array.from(new Set([...pendingInfo.priorMonths, billingMonth])).sort();
        }
    }
    const total_payable = monthly_fee + previous_arrears;
    const [yearStr, monthStr] = billingMonth.split("-");
    const cleanYearMonth = `${yearStr}${monthStr}`;
    const existingMax = await findTrueMaxSuffix(FeeVoucher, "voucher_no", new RegExp(`^VCH-${cleanYearMonth}-`));
    const nextSeq = await getNextSequence(`VCH-${cleanYearMonth}`, existingMax);
    const voucher_no = `VCH-${cleanYearMonth}-${String(nextSeq).padStart(3, "0")}`;
    const parsedDueDate = payload.due_date ? new Date(payload.due_date) : null;
    const dueDate = parsedDueDate && !isNaN(parsedDueDate.getTime())
        ? parsedDueDate
        : new Date(Date.UTC(Number.parseInt(yearStr, 10), Number.parseInt(monthStr, 10) - 1, dueDay));
    const operatorId = payload.userId || "SYSTEM-PORTAL";
    const operatorName = payload.operatorName || "Portal Administrator";
    const voucher = new FeeVoucher({
        voucher_no,
        gr_number: student.gr_number,
        student_name: student.student_name,
        father_name: student.father_name,
        class_name: student.class_name,
        section: student.section || "",
        student_type: "Regular",
        billing_month: billingMonth,
        voucher_mode: voucherMode,
        included_months,
        arrears_breakdown,
        issue_date: new Date(),
        due_date: dueDate,
        due_day_of_month: dueDay,
        monthly_fee,
        previous_arrears,
        total_payable,
        amount_paid: 0,
        balance_remaining: total_payable,
        payment_status: "Unpaid",
        is_reversed: false,
        base_fee: monthly_fee,
        arrears_amount: previous_arrears,
        late_fee_amount: 0,
        late_fee_applied: 0,
        total_payable_before_due: total_payable,
        total_payable_after_due: total_payable,
        notes: String(payload.notes || "").trim().slice(0, 500),
        audit_logs: [
            {
                timestamp: new Date(),
                user_id: operatorId,
                action: "VOUCHER_CREATED_MANUAL",
                note: `Single ${voucherMode === "month_only" ? "month-only" : "gross"} voucher generated manually for ${billingMonth} (months: ${included_months.join(", ")}). Monthly Fee: PKR ${monthly_fee}. Previous Arrears: PKR ${previous_arrears}.`,
            },
        ],
    });
    await runWithOptionalTransaction(async (session) => {
        await voucher.save(session ? { session } : undefined);
        // Immediately lock/supersede constituent prior vouchers rolled into this Gross voucher
        if (voucherMode === "gross" && arrears_breakdown.length > 0) {
            const constituentVoucherNos = arrears_breakdown
                .map((item) => item.voucher_no)
                .filter((vno) => Boolean(vno));
            if (constituentVoucherNos.length > 0) {
                await FeeVoucher.updateMany({
                    voucher_no: { $in: constituentVoucherNos },
                    gr_number: student.gr_number,
                    consolidated_into_voucher_no: null,
                    payment_status: { $in: ["Unpaid", "Partial"] },
                }, {
                    $set: { consolidated_into_voucher_no: voucher.voucher_no },
                    $push: {
                        audit_logs: {
                            timestamp: new Date(),
                            user_id: operatorId,
                            action: "CONSOLIDATED_INTO_GROSS_VOUCHER",
                            note: `Locked and rolled into Gross Voucher ${voucher.voucher_no} (${billingMonth}) by ${operatorName}. Collect against ${voucher.voucher_no}.`,
                        },
                    },
                }, session ? { session } : undefined);
            }
        }
    });
    await recordAuditEvent({
        action: "VOUCHER_GENERATED",
        action_category: "Billing",
        entity_type: "FeeVoucher",
        entity_id: voucher.voucher_no,
        student_gr: voucher.gr_number,
        student_name: voucher.student_name,
        class_name: voucher.class_name,
        amount: total_payable,
        operator_name: operatorName,
        operator_id: operatorId,
        description: `Voucher #${voucher_no} manually generated for ${student.student_name} (${student.gr_number}) for billing month ${billingMonth}.`,
        severity: "Info",
        details: {
            voucher_no,
            billing_month: billingMonth,
            monthly_fee,
            previous_arrears,
            due_date: voucher.due_date,
        },
    });
    return {
        success: true,
        message: `Voucher #${voucher_no} successfully generated for ${student.student_name}.`,
        voucher,
    };
};
/**
 * Fetch paid receipts list (fee_payments & legacy voucher receipts)
 * - Properly honors billingMonth filter on FeePayment
 * - Excludes Reversed receipts from active receipts ledger
 */
export const fetchReceipts = async (params = {}) => {
    const andConditions = [{ status: { $ne: "Reversed" } }];
    if (params.billingMonth && isValidBillingMonth(params.billingMonth)) {
        const cleanYM = params.billingMonth.replace("-", "");
        andConditions.push({
            $or: [
                { billing_month: params.billingMonth },
                { voucher_no: { $regex: `^VCH-${cleanYM}-` } },
                { payment_date: { $regex: `^${escapeRegex(params.billingMonth)}-` } },
            ],
        });
    }
    if (params.q && params.q.trim()) {
        const safeQ = escapeRegex(params.q.trim());
        andConditions.push({
            $or: [
                { receipt_no: { $regex: safeQ, $options: "i" } },
                { voucher_no: { $regex: safeQ, $options: "i" } },
                { gr_number: { $regex: safeQ, $options: "i" } },
                { student_name: { $regex: safeQ, $options: "i" } },
                { recorded_by_name: { $regex: safeQ, $options: "i" } },
            ],
        });
    }
    const query = andConditions.length > 0 ? { $and: andConditions } : {};
    const { page, limit, skip } = parsePagination(params.page, params.limit, 25, 500);
    const [payments, paymentTotal] = await Promise.all([
        FeePayment.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        FeePayment.countDocuments(query),
    ]);
    if (paymentTotal > 0 || (await FeePayment.estimatedDocumentCount()) > 0) {
        return {
            data: payments,
            total: paymentTotal,
            page,
            totalPages: Math.ceil(paymentTotal / limit) || 1,
            count: payments.length,
        };
    }
    // Fallback to legacy FeeVoucher records ONLY when FeePayment collection is completely empty
    const vQuery = {
        payment_status: { $in: ["Paid", "Partial"] },
        receipt_no: { $ne: null },
    };
    if (params.billingMonth && isValidBillingMonth(params.billingMonth)) {
        vQuery.billing_month = params.billingMonth;
    }
    if (params.q && params.q.trim()) {
        const safeQ = escapeRegex(params.q.trim());
        vQuery.$or = [
            { receipt_no: { $regex: safeQ, $options: "i" } },
            { voucher_no: { $regex: safeQ, $options: "i" } },
            { gr_number: { $regex: safeQ, $options: "i" } },
            { student_name: { $regex: safeQ, $options: "i" } },
            { collected_by: { $regex: safeQ, $options: "i" } },
            { recorded_by_name: { $regex: safeQ, $options: "i" } },
        ];
    }
    const [vouchers, vTotal] = await Promise.all([
        FeeVoucher.find(vQuery)
            .sort({ paid_date: -1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        FeeVoucher.countDocuments(vQuery),
    ]);
    const mapped = vouchers.map((v) => {
        const dt = v.payment_date || v.paid_date;
        const parts = dt ? getKarachiDateTimeParts(new Date(dt)) : null;
        return {
            _id: v._id,
            receipt_no: v.receipt_no,
            voucher_no: v.voucher_no,
            gr_number: v.gr_number,
            student_name: v.student_name,
            class_name: v.class_name,
            amount_received: v.amount_paid || v.total_payable_before_due || 0,
            payment_date: parts ? parts.dateStr : "N/A",
            payment_time: v.payment_time || (parts ? parts.timeStr : "N/A"),
            recorded_by_name: v.recorded_by_name || v.collected_by || "Not Recorded",
            recorded_by_user_id: v.recorded_by_user_id || "—",
            billing_month: v.billing_month,
        };
    });
    return {
        data: mapped,
        total: vTotal,
        page,
        totalPages: Math.ceil(vTotal / limit) || 1,
        count: mapped.length,
    };
};
/**
 * Read-only preview of a student's pending unpaid/partial months and already-paid months
 * so the UI can cleanly issue either a Specified Month Only or Gross Consolidated voucher.
 */
export const getStudentPendingMonthsSummary = async (grNumber) => {
    const rawGr = String(grNumber || "").trim();
    const normalizedGr = normalizeGrNumber(rawGr);
    const student = await Student.findOne({
        gr_number: { $in: [rawGr, normalizedGr] },
    })
        .select("gr_number student_name father_name class_name monthly_fee student_type fee_exempt status")
        .lean();
    if (!student) {
        return {
            success: false,
            message: `Student with GR #${rawGr} not found.`,
        };
    }
    let monthlyFee = Number(student.monthly_fee) || 0;
    if (monthlyFee <= 0) {
        const classFee = await FeeStructure.findOne({
            class_name: {
                $regex: `^${escapeRegex(student.class_name.trim())}$`,
                $options: "i",
            },
        })
            .select("monthly_tuition_fee")
            .lean();
        if (classFee) {
            monthlyFee = Number(classFee.monthly_tuition_fee) || 0;
        }
    }
    const allVouchers = await FeeVoucher.find({ gr_number: student.gr_number })
        .sort({ billing_month: 1 })
        .select("voucher_no billing_month voucher_mode payment_status balance_remaining monthly_fee base_fee previous_arrears arrears_amount total_payable amount_paid included_months consolidated_into_voucher_no")
        .lean();
    const unpaidVouchers = allVouchers
        .filter((v) => !v.consolidated_into_voucher_no &&
        (v.payment_status === "Unpaid" || v.payment_status === "Partial"))
        .map((v) => ({
        billing_month: v.billing_month,
        voucher_no: v.voucher_no,
        voucher_mode: v.voucher_mode || "gross",
        payment_status: v.payment_status,
        balance_remaining: getVoucherRemainingBalance(v),
        included_months: Array.isArray(v.included_months) && v.included_months.length > 0
            ? v.included_months
            : [v.billing_month],
    }));
    const paidOrExemptMonthSet = new Set();
    const coveredUnpaidMonthSet = new Set();
    for (const v of allVouchers) {
        if (v.consolidated_into_voucher_no)
            continue;
        const months = Array.isArray(v.included_months) && v.included_months.length > 0
            ? v.included_months
            : [v.billing_month];
        if (v.payment_status === "Paid" || v.payment_status === "Exempt") {
            for (const m of months)
                paidOrExemptMonthSet.add(m);
        }
        else if (v.payment_status === "Unpaid" || v.payment_status === "Partial") {
            for (const m of months)
                coveredUnpaidMonthSet.add(m);
        }
    }
    return {
        success: true,
        student: {
            gr_number: student.gr_number,
            student_name: student.student_name,
            father_name: student.father_name,
            class_name: student.class_name,
            monthly_fee: monthlyFee,
            status: student.status,
            isOrphanage: isOrphanageStudent(student),
        },
        unpaidVouchers,
        paidOrExemptMonths: Array.from(paidOrExemptMonthSet).sort(),
        coveredUnpaidMonths: Array.from(coveredUnpaidMonthSet).sort(),
    };
};
//# sourceMappingURL=voucher.service.js.map