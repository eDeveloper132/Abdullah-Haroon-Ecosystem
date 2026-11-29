import { FeeVoucher } from "../models/voucher.model.js";
import { Student } from "../models/student.model.js";
import { FeeStructure } from "../models/fee.model.js";
import { FeePayment } from "../models/payment.model.js";
import { recordAuditEvent } from "./audit.service.js";
import { escapeRegex } from "../utils/parsers.js";
/**
 * Format Date to YYYY-MM
 */
export const getCurrentBillingMonth = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
};
/**
 * Step 3: One-Click Bulk Monthly Voucher Generation
 * Strictly enforces all business rules:
 * - Orphanage student rule: base_fee=0, arrears=0, late_fee=0, status=Exempt
 * - Automatic arrears carry-forward from prior unpaid billing records
 * - Tamper-proof sequential numbering: VCH-YYYYMM-XXX
 */
export const generateMonthlyVouchers = async (options = {}) => {
    const billingMonth = options.billingMonth || getCurrentBillingMonth();
    const userId = options.userId || "ADMIN";
    // Parse Year and Month for dates and formatting
    const parts = billingMonth.split("-");
    const yearStr = parts[0] || String(new Date().getFullYear());
    const monthStr = parts[1] || String(new Date().getMonth() + 1).padStart(2, "0");
    const year = parseInt(yearStr, 10);
    const monthIndex = parseInt(monthStr, 10) - 1; // 0-based
    const cleanYearMonth = `${yearStr}${monthStr}`;
    // Query all active students (case-insensitive for safety)
    const activeStudents = await Student.find({
        status: { $regex: /^active$/i },
    }).sort({ class_name: 1, section: 1, gr_number: 1 });
    // Query global class fee structures
    const feeStructures = await FeeStructure.find().lean();
    const feeMap = new Map();
    for (const fs of feeStructures) {
        feeMap.set(fs.class_name.trim().toLowerCase(), fs);
    }
    // Find highest existing voucher sequence for this billing month
    const existingVouchersForMonth = await FeeVoucher.find({ billing_month: billingMonth })
        .select("voucher_no gr_number")
        .lean();
    const existingGrSet = new Set();
    let highestSeq = 0;
    for (const v of existingVouchersForMonth) {
        existingGrSet.add(v.gr_number);
        // Parse sequence from VCH-YYYYMM-XXX
        const parts = v.voucher_no.split("-");
        if (parts.length === 3 && parts[2]) {
            const seq = parseInt(parts[2], 10);
            if (!isNaN(seq) && seq > highestSeq) {
                highestSeq = seq;
            }
        }
    }
    let generatedCount = 0;
    let skippedCount = 0;
    let exemptCount = 0;
    let regularCount = 0;
    let totalBilledAmount = 0;
    let currentSeq = highestSeq;
    for (const student of activeStudents) {
        // Check if already generated for this student in this month
        if (existingGrSet.has(student.gr_number)) {
            skippedCount++;
            continue;
        }
        currentSeq++;
        const voucher_no = `VCH-${cleanYearMonth}-${String(currentSeq).padStart(3, "0")}`;
        // Rule 4: Orphanage students are strictly excluded from voucher generation
        const isOrphanage = (student.student_type && student.student_type.toLowerCase() === "orphanage") ||
            student.fee_exempt === true;
        if (isOrphanage) {
            exemptCount++;
            continue;
        }
        // Rule 1: Individual Student-Level Fixed Monthly Fee
        let monthly_fee = student.monthly_fee || 0;
        if (monthly_fee === 0) {
            const classKey = student.class_name.trim().toLowerCase();
            const classFee = feeMap.get(classKey);
            monthly_fee = classFee?.monthly_tuition_fee || 0;
        }
        const due_day_of_month = options.dueDayOverride || 10;
        const issue_date = new Date(year, monthIndex, 1);
        const due_date = new Date(year, monthIndex, Math.min(28, due_day_of_month));
        // Automatic Arrears Carry-Forward:
        // Query prior unpaid & partial vouchers for this gr_number
        const priorVouchers = await FeeVoucher.find({
            gr_number: student.gr_number,
            billing_month: { $lt: billingMonth },
            payment_status: { $in: ["Unpaid", "Partial"] },
        })
            .sort({ billing_month: -1 })
            .lean();
        let previous_arrears = 0;
        for (const p of priorVouchers) {
            if (p.balance_remaining !== undefined && p.balance_remaining !== null) {
                previous_arrears += p.balance_remaining;
            }
            else {
                const fee = p.monthly_fee || p.base_fee || 0;
                const paid = p.amount_paid || 0;
                previous_arrears += Math.max(0, fee - paid);
            }
        }
        // Rule 3: Zero Late Fee / No Penalty Policy
        const total_payable = monthly_fee + previous_arrears;
        const voucher = new FeeVoucher({
            voucher_no,
            gr_number: student.gr_number,
            student_name: student.student_name,
            father_name: student.father_name,
            class_name: student.class_name,
            section: student.section || "",
            student_type: "Regular",
            billing_month: billingMonth,
            issue_date,
            due_date,
            due_day_of_month,
            monthly_fee,
            previous_arrears,
            total_payable,
            amount_paid: 0,
            balance_remaining: total_payable,
            payment_status: "Unpaid",
            // Legacy fields for backward compatibility:
            base_fee: monthly_fee,
            arrears_amount: previous_arrears,
            late_fee_amount: 0,
            late_fee_applied: 0,
            total_payable_before_due: total_payable,
            total_payable_after_due: total_payable,
            audit_logs: [
                {
                    timestamp: new Date(),
                    user_id: userId,
                    action: "VOUCHER_GENERATED",
                    note: `Regular billing for ${billingMonth}. Monthly Fee: PKR ${monthly_fee}. Previous Arrears: PKR ${previous_arrears}. Total Payable: PKR ${total_payable}.`,
                },
            ],
        });
        await voucher.save();
        generatedCount++;
        regularCount++;
        totalBilledAmount += total_payable;
    }
    // Audit event for batch vouchers generation
    if (generatedCount > 0) {
        recordAuditEvent({
            action: "BATCH_VOUCHERS_GENERATED",
            action_category: "Billing",
            entity_type: "FeeVoucher",
            entity_id: `VCH-${billingMonth.replace("-", "")}`,
            amount: totalBilledAmount,
            operator_name: "Miss Hina",
            operator_id: userId,
            description: `Monthly billing: ${generatedCount} vouchers generated for ${billingMonth}. Total billed: PKR ${totalBilledAmount} (${exemptCount} exempt, ${skippedCount} skipped).`,
            severity: "Success",
            details: {
                billingMonth,
                generatedCount,
                skippedCount,
                exemptCount,
                regularCount,
                totalBilledAmount,
            },
        }).catch(() => { });
    }
    return {
        billingMonth,
        totalActiveStudents: activeStudents.length,
        generatedCount,
        skippedCount,
        exemptCount,
        regularCount,
        totalBilledAmount,
    };
};
/**
 * Step 4 & 5: Fee Collection & Partial Payment Recording (Rules 3, 5, 6)
 * - Supports partial payments at collection time (carrying forward remaining balance).
 * - Automatic staff attribution: captures recorded_by_name and recorded_by_user_id.
 * - Exact server date (YYYY-MM-DD) and timestamp (HH:mm:ss) recorded into fee_payments table.
 * - Zero late fee penalty applied.
 */
export const collectFee = async (voucher_no_or_gr, options = {}) => {
    const operatorId = options.operatorId || "USR-102";
    const operatorName = options.operatorName || (options.operatorId === "USR-102" ? "Miss Hina" : options.operatorId || "Miss Hina");
    const now = options.postingDate || new Date();
    const payment_date = now.toISOString().split("T")[0];
    const payment_time = now.toTimeString().split(" ")[0];
    // Search by voucher_no or by gr_number (most recent unpaid or partial)
    let voucher = await FeeVoucher.findOne({ voucher_no: voucher_no_or_gr.trim() });
    if (!voucher) {
        const grQuery = {
            gr_number: voucher_no_or_gr.trim(),
            payment_status: { $in: ["Unpaid", "Partial"] },
        };
        if (options.billingMonth) {
            grQuery.billing_month = options.billingMonth;
        }
        voucher = await FeeVoucher.findOne(grQuery).sort({ billing_month: -1 });
    }
    if (!voucher) {
        return {
            success: false,
            message: `No active unpaid/partial voucher found for "${voucher_no_or_gr}".`,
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
    // Calculate outstanding balance
    const totalPayable = voucher.total_payable || voucher.total_payable_before_due || ((voucher.monthly_fee || voucher.base_fee || 0) + (voucher.previous_arrears || voucher.arrears_amount || 0));
    const currentPaid = voucher.amount_paid || 0;
    const currentBalance = voucher.balance_remaining !== undefined && voucher.balance_remaining !== null
        ? voucher.balance_remaining
        : Math.max(0, totalPayable - currentPaid);
    // Partial Payment Support (Rule 5):
    // If payment_amount is passed, use it up to currentBalance; otherwise default to full remaining balance
    const requestedAmount = options.payment_amount !== undefined && options.payment_amount !== null && options.payment_amount > 0
        ? Number(options.payment_amount)
        : currentBalance;
    const amount_received = Math.min(currentBalance, requestedAmount);
    if (amount_received <= 0) {
        return {
            success: false,
            message: "Payment amount must be greater than 0.",
            voucher,
        };
    }
    // Generate sequential receipt number REC-YYYYMM-XXX
    const yearStr = String(now.getFullYear());
    const monthStr = String(now.getMonth() + 1).padStart(2, "0");
    const cleanYearMonth = `${yearStr}${monthStr}`;
    // Find max receipt number for this month from FeePayment or FeeVoucher
    let nextReceiptSeq = 1;
    const [lastPayment, lastVoucher] = await Promise.all([
        FeePayment.findOne({ receipt_no: { $regex: `^REC-${cleanYearMonth}-` } })
            .sort({ receipt_no: -1 })
            .select("receipt_no")
            .lean(),
        FeeVoucher.findOne({ receipt_no: { $regex: `^REC-${cleanYearMonth}-` } })
            .sort({ receipt_no: -1 })
            .select("receipt_no")
            .lean(),
    ]);
    const candidates = [lastPayment?.receipt_no, lastVoucher?.receipt_no].filter(Boolean);
    for (const c of candidates) {
        if (c) {
            const parts = c.split("-");
            if (parts.length === 3 && parts[2]) {
                const s = parseInt(parts[2], 10);
                if (!isNaN(s) && s >= nextReceiptSeq) {
                    nextReceiptSeq = s + 1;
                }
            }
        }
    }
    const receipt_no = `REC-${cleanYearMonth}-${String(nextReceiptSeq).padStart(3, "0")}`;
    // 1. Audit log transaction in Table 3: fee_payments
    const paymentRecord = new FeePayment({
        receipt_no,
        voucher_no: voucher.voucher_no,
        gr_number: voucher.gr_number,
        student_name: voucher.student_name,
        class_name: voucher.class_name,
        amount_received,
        payment_date,
        payment_time,
        recorded_by_name: operatorName,
        recorded_by_user_id: operatorId,
        payment_method: options.payment_method || "Cash",
        notes: options.notes || "",
    });
    await paymentRecord.save();
    // 2. Update Voucher
    const newAmountPaid = currentPaid + amount_received;
    const newBalanceRemaining = Math.max(0, totalPayable - newAmountPaid);
    const newStatus = newBalanceRemaining === 0 ? "Paid" : "Partial";
    voucher.amount_paid = newAmountPaid;
    voucher.balance_remaining = newBalanceRemaining;
    voucher.payment_status = newStatus;
    voucher.receipt_no = receipt_no;
    voucher.payment_date = now;
    voucher.payment_time = payment_time;
    voucher.recorded_by_name = operatorName;
    voucher.recorded_by_user_id = operatorId;
    voucher.paid_date = now;
    voucher.collected_by = operatorName;
    voucher.late_fee_applied = 0; // Rule 3: Zero late fee policy
    voucher.audit_logs.push({
        timestamp: now,
        user_id: operatorId,
        action: "FEE_COLLECTED",
        note: `Amount PKR ${amount_received} received by ${operatorName} (${operatorId}). Status: ${newStatus}. Balance Remaining: PKR ${newBalanceRemaining}. Receipt: ${receipt_no}.`,
    });
    await voucher.save();
    // Record fee collection in central audit trail
    recordAuditEvent({
        action: "FEE_COLLECTION",
        action_category: "Financial",
        entity_type: "FeePayment",
        entity_id: receipt_no,
        student_gr: voucher.gr_number,
        student_name: voucher.student_name,
        class_name: voucher.class_name,
        amount: amount_received,
        operator_name: operatorName,
        operator_id: operatorId,
        description: `Payment of PKR ${amount_received} collected for Voucher #${voucher.voucher_no} (Receipt #${receipt_no}) by ${operatorName}.`,
        severity: "Success",
        details: {
            voucher_no: voucher.voucher_no,
            receipt_no,
            amount_paid: amount_received,
            payment_status: newStatus,
            balance_remaining: newBalanceRemaining,
        },
    }).catch(() => { });
    return {
        success: true,
        message: `Payment of PKR ${amount_received} recorded for ${voucher.student_name} (${voucher.gr_number}). Status: ${newStatus}. Receipt #${receipt_no} issued by ${operatorName}.`,
        voucher,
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
 * Step 4: Class-Wise Voucher Querying (sorted by class and section for printing)
 */
export const fetchVouchers = async (params = {}) => {
    const query = {};
    if (params.billingMonth) {
        query.billing_month = params.billingMonth;
    }
    if (params.class_name && params.class_name !== "all") {
        query.class_name = params.class_name;
    }
    if (params.section && params.section !== "all") {
        query.section = params.section;
    }
    if (params.status && params.status !== "all") {
        if (params.status.toLowerCase() === "pending" || params.status.toLowerCase() === "pending_dues") {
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
    const page = Math.max(1, params.page || 1);
    const limit = params.limit ? Math.min(500, params.limit) : 50;
    const skip = (page - 1) * limit;
    // Sorted by class_name and section as specified in Step 4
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
 * Aggregate voucher statistics for a billing month
 */
export const computeVoucherStats = async (billingMonth) => {
    const match = {};
    if (billingMonth)
        match.billing_month = billingMonth;
    const [total, paid, partial, unpaid, exempt, aggregated] = await Promise.all([
        FeeVoucher.countDocuments(match),
        FeeVoucher.countDocuments({ ...match, payment_status: "Paid" }),
        FeeVoucher.countDocuments({ ...match, payment_status: "Partial" }),
        FeeVoucher.countDocuments({ ...match, payment_status: "Unpaid" }),
        FeeVoucher.countDocuments({ ...match, payment_status: "Exempt" }),
        FeeVoucher.aggregate([
            { $match: match },
            {
                $group: {
                    _id: null,
                    totalBilled: {
                        $sum: { $ifNull: ["$total_payable", { $ifNull: ["$total_payable_before_due", 0] }] },
                    },
                    totalCollected: {
                        $sum: {
                            $cond: [
                                { $gt: ["$amount_paid", 0] },
                                "$amount_paid",
                                {
                                    $cond: [
                                        { $eq: ["$payment_status", "Paid"] },
                                        { $add: [{ $ifNull: ["$total_payable_before_due", 0] }, { $ifNull: ["$late_fee_applied", 0] }] },
                                        0,
                                    ],
                                },
                            ],
                        },
                    },
                    totalPending: {
                        $sum: {
                            $cond: [
                                { $eq: ["$payment_status", "Paid"] },
                                0,
                                {
                                    $ifNull: [
                                        "$balance_remaining",
                                        { $subtract: [{ $ifNull: ["$total_payable_before_due", 0] }, { $ifNull: ["$amount_paid", 0] }] },
                                    ],
                                },
                            ],
                        },
                    },
                },
            },
        ]),
    ]);
    const stats = aggregated[0] || { totalBilled: 0, totalCollected: 0, totalPending: 0 };
    return {
        totalVouchers: total,
        paidCount: paid,
        partialCount: partial,
        unpaidCount: unpaid,
        exemptCount: exempt,
        totalBilled: stats.totalBilled || 0,
        totalCollected: stats.totalCollected || 0,
        totalPending: stats.totalPending || 0,
    };
};
/**
 * Delete a voucher by MongoDB ID or Voucher Number
 */
export const deleteVoucherById = async (idOrVoucherNo) => {
    let deleted = null;
    if (idOrVoucherNo.match(/^[0-9a-fA-F]{24}$/)) {
        deleted = await FeeVoucher.findByIdAndDelete(idOrVoucherNo);
    }
    if (!deleted) {
        deleted = await FeeVoucher.findOneAndDelete({ voucher_no: idOrVoucherNo.trim() });
    }
    if (!deleted) {
        return {
            success: false,
            message: `Fee voucher with identifier "${idOrVoucherNo}" not found.`,
            data: null,
        };
    }
    recordAuditEvent({
        action: "VOUCHER_DELETED",
        action_category: "Billing",
        entity_type: "FeeVoucher",
        entity_id: deleted.voucher_no,
        student_gr: deleted.gr_number,
        student_name: deleted.student_name,
        class_name: deleted.class_name,
        amount: deleted.total_payable || deleted.monthly_fee || 0,
        operator_name: "Miss Hina",
        operator_id: "USR-102",
        description: `Billing voucher #${deleted.voucher_no} deleted for ${deleted.student_name} (GR #${deleted.gr_number}).`,
        severity: "Warning",
        details: { voucher_no: deleted.voucher_no, billing_month: deleted.billing_month },
    }).catch(() => { });
    return {
        success: true,
        message: `Voucher #${deleted.voucher_no} for ${deleted.student_name} (${deleted.gr_number}) successfully deleted.`,
        data: deleted,
    };
};
/**
 * Bulk delete vouchers by array of IDs or Voucher Numbers
 */
export const batchDeleteVouchers = async (idsOrVoucherNos) => {
    if (!Array.isArray(idsOrVoucherNos) || idsOrVoucherNos.length === 0) {
        return {
            success: false,
            deletedCount: 0,
            message: "No voucher IDs provided for batch deletion.",
        };
    }
    const objectIds = idsOrVoucherNos.filter((id) => id.match(/^[0-9a-fA-F]{24}$/));
    const voucherNos = idsOrVoucherNos.map((v) => v.trim());
    const result = await FeeVoucher.deleteMany({
        $or: [
            { _id: { $in: objectIds } },
            { voucher_no: { $in: voucherNos } },
        ],
    });
    if (result.deletedCount && result.deletedCount > 0) {
        recordAuditEvent({
            action: "VOUCHER_BATCH_DELETED",
            action_category: "Billing",
            entity_type: "FeeVoucher",
            entity_id: `BATCH-VCH-DEL-${Date.now()}`,
            operator_name: "Miss Hina",
            operator_id: "USR-102",
            description: `Bulk deletion: ${result.deletedCount} billing voucher(s) permanently removed.`,
            severity: "Critical",
            details: { deletedCount: result.deletedCount },
        }).catch(() => { });
    }
    return {
        success: true,
        deletedCount: result.deletedCount || 0,
        message: `Successfully deleted ${result.deletedCount || 0} fee voucher(s).`,
    };
};
/**
 * Reverse a fee collection (Cashier Refund / Reversal)
 */
export const reverseFeeCollection = async (target, options = {}) => {
    const operatorId = options.operatorId || "OPERATOR-1";
    const reason = options.reason || "Payment reversed by cashier/administrator";
    const voucher = await FeeVoucher.findOne({
        $or: [
            { voucher_no: target.trim() },
            { receipt_no: target.trim() },
            { _id: target.match(/^[0-9a-fA-F]{24}$/) ? target : null },
        ],
    });
    if (!voucher) {
        return {
            success: false,
            message: `No voucher found matching identifier "${target}".`,
        };
    }
    if (voucher.payment_status !== "Paid") {
        return {
            success: false,
            message: `Voucher ${voucher.voucher_no} is currently "${voucher.payment_status}", not Paid. Cannot reverse.`,
        };
    }
    const previousReceipt = voucher.receipt_no;
    voucher.payment_status = "Unpaid";
    voucher.paid_date = null;
    voucher.late_fee_applied = 0;
    voucher.audit_logs.push({
        timestamp: new Date(),
        user_id: operatorId,
        action: "FEE_COLLECTION_REVERSED",
        note: `Collection reversed for receipt ${previousReceipt}. Reason: ${reason}.`,
    });
    await voucher.save();
    // Record reversal in central audit trail
    recordAuditEvent({
        action: "PAYMENT_REVERSAL",
        action_category: "Financial",
        entity_type: "FeeVoucher",
        entity_id: voucher.voucher_no,
        student_gr: voucher.gr_number,
        student_name: voucher.student_name,
        class_name: voucher.class_name,
        amount: voucher.total_payable || voucher.total_payable_before_due || 0,
        operator_name: operatorId,
        operator_id: operatorId,
        description: `Payment for Voucher #${voucher.voucher_no} (Receipt #${previousReceipt}) was reversed by ${operatorId}. Reason: ${reason}`,
        severity: "Warning",
        details: {
            voucher_no: voucher.voucher_no,
            receipt_no: previousReceipt,
            reversal_reason: reason,
        },
    }).catch(() => { });
    return {
        voucher,
    };
};
/**
 * Create a single manual fee voucher for a student
 */
export const createSingleVoucher = async (payload) => {
    const student = await Student.findOne({ gr_number: payload.gr_number.trim() });
    if (!student) {
        return {
            success: false,
            message: `Student with GR #${payload.gr_number} not found.`,
        };
    }
    const existing = await FeeVoucher.findOne({
        gr_number: student.gr_number,
        billing_month: payload.billing_month,
    });
    if (existing) {
        return {
            success: false,
            message: `Voucher #${existing.voucher_no} already exists for ${student.student_name} (${student.gr_number}) in billing cycle ${payload.billing_month}.`,
        };
    }
    const parts = payload.billing_month.split("-");
    const yearStr = parts[0] || String(new Date().getFullYear());
    const monthStr = parts[1] || String(new Date().getMonth() + 1).padStart(2, "0");
    const cleanYearMonth = `${yearStr}${monthStr}`;
    // Find max sequence
    const lastVoucher = await FeeVoucher.findOne({
        voucher_no: { $regex: `^VCH-${cleanYearMonth}-` },
    })
        .sort({ voucher_no: -1 })
        .select("voucher_no")
        .lean();
    let nextSeq = 1;
    if (lastVoucher && lastVoucher.voucher_no) {
        const vParts = lastVoucher.voucher_no.split("-");
        if (vParts.length === 3 && vParts[2]) {
            const s = parseInt(vParts[2], 10);
            if (!isNaN(s))
                nextSeq = s + 1;
        }
    }
    const voucher_no = `VCH-${cleanYearMonth}-${String(nextSeq).padStart(3, "0")}`;
    // Rule 4: Orphanage students are strictly excluded from voucher generation
    const isOrphanage = (student.student_type && student.student_type.toLowerCase() === "orphanage") ||
        student.fee_exempt === true;
    if (isOrphanage) {
        return {
            success: false,
            message: `Orphanage (Ashiana) student ${student.student_name} is permanently fee-exempt. Monthly fee vouchers are strictly not generated for Orphanage students.`,
        };
    }
    // Rule 7: Left students excluded from billing
    if (student.status && student.status.toLowerCase() === "left") {
        return {
            success: false,
            message: `Student ${student.student_name} (GR #${student.gr_number}) is currently marked as Left. Please reactivate student before generating a fee voucher.`,
        };
    }
    const base_fee = payload.base_fee !== undefined ? payload.base_fee : (student.monthly_fee || 0);
    const total_payable = base_fee;
    const voucher = new FeeVoucher({
        voucher_no,
        gr_number: student.gr_number,
        student_name: student.student_name,
        father_name: student.father_name,
        class_name: student.class_name,
        section: student.section || "",
        student_type: "Regular",
        billing_month: payload.billing_month,
        issue_date: new Date(),
        due_date: payload.due_date ? new Date(payload.due_date) : new Date(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, 10),
        due_day_of_month: 10,
        monthly_fee: base_fee,
        previous_arrears: 0,
        total_payable,
        amount_paid: 0,
        balance_remaining: total_payable,
        payment_status: "Unpaid",
        base_fee,
        arrears_amount: 0,
        late_fee_amount: 0,
        late_fee_applied: 0,
        total_payable_before_due: total_payable,
        total_payable_after_due: total_payable,
        notes: payload.notes || "",
        audit_logs: [
            {
                timestamp: new Date(),
                user_id: payload.userId || "ADMIN",
                action: "VOUCHER_CREATED_MANUAL",
                note: `Single voucher generated manually for ${payload.billing_month}. Monthly Fee: PKR ${base_fee}.`,
            },
        ],
    });
    await voucher.save();
    // Record voucher generation in central audit trail
    recordAuditEvent({
        action: "VOUCHER_GENERATED",
        action_category: "Billing",
        entity_type: "FeeVoucher",
        entity_id: voucher.voucher_no,
        student_gr: voucher.gr_number,
        student_name: voucher.student_name,
        class_name: voucher.class_name,
        amount: voucher.total_payable_before_due || base_fee,
        operator_name: payload.userId || "Miss Hina",
        operator_id: payload.userId || "USR-102",
        description: `Voucher #${voucher_no} manually generated for ${student.student_name} (${student.gr_number}) for billing month ${payload.billing_month}.`,
        severity: "Info",
        details: {
            voucher_no,
            billing_month: payload.billing_month,
            due_date: voucher.due_date,
        },
    }).catch(() => { });
    return {
        success: true,
        message: `Voucher #${voucher_no} successfully generated for ${student.student_name}.`,
        voucher,
    };
};
/**
 * Fetch paid receipts list (Table 3: fee_payments & legacy voucher receipts)
 */
export const fetchReceipts = async (params = {}) => {
    const query = {};
    if (params.q && params.q.trim()) {
        const safeQ = escapeRegex(params.q.trim());
        query.$or = [
            { receipt_no: { $regex: safeQ, $options: "i" } },
            { voucher_no: { $regex: safeQ, $options: "i" } },
            { gr_number: { $regex: safeQ, $options: "i" } },
            { student_name: { $regex: safeQ, $options: "i" } },
            { recorded_by_name: { $regex: safeQ, $options: "i" } },
        ];
    }
    const page = Math.max(1, params.page || 1);
    const limit = params.limit ? Math.min(200, params.limit) : 25;
    const skip = (page - 1) * limit;
    // First check FeePayment collection
    const [payments, paymentTotal] = await Promise.all([
        FeePayment.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        FeePayment.countDocuments(query),
    ]);
    if (paymentTotal > 0) {
        return {
            data: payments,
            total: paymentTotal,
            page,
            totalPages: Math.ceil(paymentTotal / limit) || 1,
            count: payments.length,
        };
    }
    // Fallback to legacy FeeVoucher records if FeePayment collection is empty
    const vQuery = {
        payment_status: { $in: ["Paid", "Partial"] },
        receipt_no: { $ne: null },
    };
    if (params.billingMonth) {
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
        FeeVoucher.find(vQuery).sort({ paid_date: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
        FeeVoucher.countDocuments(vQuery),
    ]);
    const mapped = vouchers.map((v) => ({
        _id: v._id,
        receipt_no: v.receipt_no,
        voucher_no: v.voucher_no,
        gr_number: v.gr_number,
        student_name: v.student_name,
        class_name: v.class_name,
        amount_received: v.amount_paid || v.total_payable_before_due || 0,
        payment_date: v.payment_date ? new Date(v.payment_date).toISOString().split("T")[0] : v.paid_date ? new Date(v.paid_date).toISOString().split("T")[0] : "N/A",
        payment_time: v.payment_time || (v.paid_date ? new Date(v.paid_date).toTimeString().split(" ")[0] : "N/A"),
        recorded_by_name: v.recorded_by_name || v.collected_by || "Miss Hina",
        recorded_by_user_id: v.recorded_by_user_id || "USR-102",
        billing_month: v.billing_month,
    }));
    return {
        data: mapped,
        total: vTotal,
        page,
        totalPages: Math.ceil(vTotal / limit) || 1,
        count: mapped.length,
    };
};
//# sourceMappingURL=voucher.service.js.map