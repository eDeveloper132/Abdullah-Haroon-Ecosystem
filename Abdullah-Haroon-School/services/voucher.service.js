import { FeeVoucher } from "../models/voucher.model.js";
import { Student } from "../models/student.model.js";
import { FeeStructure } from "../models/fee.model.js";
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
        // Check Orphanage rule
        const isOrphanage = (student.student_type && student.student_type.toLowerCase() === "orphanage") ||
            student.fee_exempt === true;
        // Issue date is 1st of billing month (or current date if current month)
        const issue_date = new Date(year, monthIndex, 1);
        if (isOrphanage) {
            // Orphanage rule: permanently 0 for fees, status = Exempt
            const due_date = new Date(year, monthIndex, 10);
            const voucher = new FeeVoucher({
                voucher_no,
                gr_number: student.gr_number,
                student_name: student.student_name,
                father_name: student.father_name,
                class_name: student.class_name,
                section: student.section || "A",
                student_type: "Orphanage",
                billing_month: billingMonth,
                issue_date,
                due_date,
                due_day_of_month: 10,
                base_fee: 0,
                arrears_amount: 0,
                late_fee_amount: 0,
                late_fee_applied: 0,
                total_payable_before_due: 0,
                total_payable_after_due: 0,
                payment_status: "Exempt",
                audit_logs: [
                    {
                        timestamp: new Date(),
                        user_id: userId,
                        action: "VOUCHER_GENERATED",
                        note: "Orphanage student: total fee exemption applied.",
                    },
                ],
            });
            await voucher.save();
            generatedCount++;
            exemptCount++;
            continue;
        }
        // Regular student: look up fee structure for class
        const classKey = student.class_name.trim().toLowerCase();
        const classFee = feeMap.get(classKey);
        const base_fee = classFee?.monthly_tuition_fee || 0;
        const due_day_of_month = options.dueDayOverride || classFee?.due_day_of_month || 10;
        const late_fee_amount = classFee?.late_fee_amount || 0;
        // Calculate due date
        const due_date = new Date(year, monthIndex, Math.min(28, due_day_of_month));
        // Automatic Arrears Carry-Forward:
        // Query prior unpaid vouchers for this gr_number
        const priorUnpaidVouchers = await FeeVoucher.find({
            gr_number: student.gr_number,
            billing_month: { $lt: billingMonth },
            payment_status: "Unpaid",
        })
            .sort({ billing_month: -1 })
            .lean();
        let arrears_amount = 0;
        if (priorUnpaidVouchers.length > 0) {
            // Rolling forward the total unpaid balance
            for (const p of priorUnpaidVouchers) {
                arrears_amount += (p.base_fee || 0);
            }
        }
        const total_payable_before_due = base_fee + arrears_amount;
        const total_payable_after_due = total_payable_before_due + late_fee_amount;
        const voucher = new FeeVoucher({
            voucher_no,
            gr_number: student.gr_number,
            student_name: student.student_name,
            father_name: student.father_name,
            class_name: student.class_name,
            section: student.section || "A",
            student_type: "Regular",
            billing_month: billingMonth,
            issue_date,
            due_date,
            due_day_of_month,
            base_fee,
            arrears_amount,
            late_fee_amount,
            late_fee_applied: 0,
            total_payable_before_due,
            total_payable_after_due,
            payment_status: "Unpaid",
            audit_logs: [
                {
                    timestamp: new Date(),
                    user_id: userId,
                    action: "VOUCHER_GENERATED",
                    note: `Regular billing for ${billingMonth}. Arrears: ${arrears_amount}.`,
                },
            ],
        });
        await voucher.save();
        generatedCount++;
        regularCount++;
        totalBilledAmount += total_payable_before_due;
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
 * Step 5: Fee Collection & Receipt Generation
 * Checks due date:
 * - If paid on or before due date: late_fee_applied = 0
 * - If paid after due date: late_fee_applied = late_fee_amount
 * Generates sequential digital receipt REC-YYYYMM-XXX
 */
export const collectFee = async (voucher_no_or_gr, options = {}) => {
    const operatorId = options.operatorId || "OPERATOR-1";
    const postingDate = options.postingDate || new Date();
    // Search by voucher_no or by gr_number (most recent unpaid)
    let voucher = await FeeVoucher.findOne({ voucher_no: voucher_no_or_gr.trim() });
    if (!voucher) {
        const grQuery = { gr_number: voucher_no_or_gr.trim(), payment_status: "Unpaid" };
        if (options.billingMonth) {
            grQuery.billing_month = options.billingMonth;
        }
        voucher = await FeeVoucher.findOne(grQuery).sort({ billing_month: -1 });
    }
    if (!voucher) {
        return {
            success: false,
            message: `No active unpaid voucher found for "${voucher_no_or_gr}".`,
        };
    }
    if (voucher.payment_status === "Paid") {
        return {
            success: false,
            message: `Voucher ${voucher.voucher_no} is already paid on ${voucher.paid_date?.toLocaleDateString()}. Receipt: ${voucher.receipt_no}`,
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
    // Automatic Late Fee Calculation:
    // Normalize date without hours for fair comparison
    const dueDateOnly = new Date(voucher.due_date);
    dueDateOnly.setHours(23, 59, 59, 999);
    const isLate = postingDate.getTime() > dueDateOnly.getTime();
    const late_fee_applied = isLate ? voucher.late_fee_amount : 0;
    const amount_paid = voucher.total_payable_before_due + late_fee_applied;
    // Generate sequential receipt number REC-YYYYMM-XXX
    const yearStr = String(postingDate.getFullYear());
    const monthStr = String(postingDate.getMonth() + 1).padStart(2, "0");
    const cleanYearMonth = `${yearStr}${monthStr}`;
    // Find max receipt number for this month
    const lastReceipt = await FeeVoucher.findOne({
        receipt_no: { $regex: `^REC-${cleanYearMonth}-` },
    })
        .sort({ receipt_no: -1 })
        .select("receipt_no")
        .lean();
    let nextReceiptSeq = 1;
    if (lastReceipt && lastReceipt.receipt_no) {
        const parts = lastReceipt.receipt_no.split("-");
        if (parts.length === 3 && parts[2]) {
            const seq = parseInt(parts[2], 10);
            if (!isNaN(seq))
                nextReceiptSeq = seq + 1;
        }
    }
    const receipt_no = `REC-${cleanYearMonth}-${String(nextReceiptSeq).padStart(3, "0")}`;
    // Update voucher
    voucher.payment_status = "Paid";
    voucher.paid_date = postingDate;
    voucher.late_fee_applied = late_fee_applied;
    voucher.receipt_no = receipt_no;
    voucher.collected_by = operatorId;
    voucher.audit_logs.push({
        timestamp: new Date(),
        user_id: operatorId,
        action: "FEE_COLLECTED",
        note: `Amount PKR ${amount_paid} received. Late fee: PKR ${late_fee_applied}. Receipt: ${receipt_no}.`,
    });
    await voucher.save();
    return {
        success: true,
        message: `Fee successfully collected for ${voucher.student_name} (${voucher.gr_number}). Receipt #${receipt_no} generated.`,
        voucher,
        receipt_no,
        amount_paid,
        late_fee_applied,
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
        query.payment_status = params.status;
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
    const [total, paid, unpaid, exempt, aggregated] = await Promise.all([
        FeeVoucher.countDocuments(match),
        FeeVoucher.countDocuments({ ...match, payment_status: "Paid" }),
        FeeVoucher.countDocuments({ ...match, payment_status: "Unpaid" }),
        FeeVoucher.countDocuments({ ...match, payment_status: "Exempt" }),
        FeeVoucher.aggregate([
            { $match: match },
            {
                $group: {
                    _id: null,
                    totalBilled: { $sum: "$total_payable_before_due" },
                    totalCollected: {
                        $sum: {
                            $cond: [
                                { $eq: ["$payment_status", "Paid"] },
                                { $add: ["$total_payable_before_due", "$late_fee_applied"] },
                                0,
                            ],
                        },
                    },
                    totalArrears: {
                        $sum: {
                            $cond: [{ $eq: ["$payment_status", "Unpaid"] }, "$total_payable_before_due", 0],
                        },
                    },
                },
            },
        ]),
    ]);
    const stats = aggregated[0] || { totalBilled: 0, totalCollected: 0, totalArrears: 0 };
    return {
        totalVouchers: total,
        paidCount: paid,
        unpaidCount: unpaid,
        exemptCount: exempt,
        totalBilled: stats.totalBilled || 0,
        totalCollected: stats.totalCollected || 0,
        totalPending: stats.totalArrears || 0,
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
    return {
        success: true,
        message: `Payment collection for receipt ${previousReceipt} (Voucher ${voucher.voucher_no}) successfully reversed. Status set back to Unpaid.`,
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
    const isOrphanage = (student.student_type && student.student_type.toLowerCase() === "orphanage") ||
        student.fee_exempt === true;
    const base_fee = isOrphanage ? 0 : payload.base_fee !== undefined ? payload.base_fee : 0;
    const late_fee_amount = isOrphanage ? 0 : payload.late_fee_amount !== undefined ? payload.late_fee_amount : 0;
    const total_payable_before_due = base_fee;
    const total_payable_after_due = base_fee + late_fee_amount;
    const voucher = new FeeVoucher({
        voucher_no,
        gr_number: student.gr_number,
        student_name: student.student_name,
        father_name: student.father_name,
        class_name: student.class_name,
        section: student.section || "A",
        student_type: isOrphanage ? "Orphanage" : "Regular",
        billing_month: payload.billing_month,
        issue_date: new Date(),
        due_date: payload.due_date ? new Date(payload.due_date) : new Date(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, 10),
        due_day_of_month: 10,
        base_fee,
        arrears_amount: 0,
        late_fee_amount,
        late_fee_applied: 0,
        total_payable_before_due,
        total_payable_after_due,
        payment_status: isOrphanage ? "Exempt" : "Unpaid",
        notes: payload.notes || "",
        audit_logs: [
            {
                timestamp: new Date(),
                user_id: payload.userId || "ADMIN",
                action: "VOUCHER_CREATED_MANUAL",
                note: `Single voucher generated manually.`,
            },
        ],
    });
    await voucher.save();
    return {
        success: true,
        message: `Voucher #${voucher_no} successfully generated for ${student.student_name}.`,
        voucher,
    };
};
/**
 * Fetch paid receipts list
 */
export const fetchReceipts = async (params = {}) => {
    const query = {
        payment_status: "Paid",
        receipt_no: { $ne: null },
    };
    if (params.billingMonth) {
        query.billing_month = params.billingMonth;
    }
    if (params.q && params.q.trim()) {
        const safeQ = escapeRegex(params.q.trim());
        query.$or = [
            { receipt_no: { $regex: safeQ, $options: "i" } },
            { voucher_no: { $regex: safeQ, $options: "i" } },
            { gr_number: { $regex: safeQ, $options: "i" } },
            { student_name: { $regex: safeQ, $options: "i" } },
            { collected_by: { $regex: safeQ, $options: "i" } },
        ];
    }
    const page = Math.max(1, params.page || 1);
    const limit = params.limit ? Math.min(200, params.limit) : 25;
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
        FeeVoucher.find(query).sort({ paid_date: -1 }).skip(skip).limit(limit).lean(),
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
//# sourceMappingURL=voucher.service.js.map