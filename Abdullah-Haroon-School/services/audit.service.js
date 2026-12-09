import crypto from "node:crypto";
import { AuditLog } from "../models/audit.model.js";
import { FeePayment } from "../models/payment.model.js";
import { FeeVoucher } from "../models/voucher.model.js";
import { Student } from "../models/student.model.js";
import { Teacher } from "../models/teacher.model.js";
import { Attendance } from "../models/attendance.model.js";
import { StudentAttendance } from "../models/student-attendance.model.js";
import { Salary } from "../models/salary.model.js";
import { Expense } from "../models/expense.model.js";
import { getNextSequence } from "../models/counter.model.js";
import { escapeRegex, getKarachiDateTimeParts, parsePagination, } from "../utils/parsers.js";
/**
 * Record a single append-only, hash-chained audit entry with canonical Asia/Karachi timestamp.
 */
export const recordAuditEvent = async (params) => {
    try {
        const now = new Date();
        const { dateStr: created_date, timeStr: created_time } = getKarachiDateTimeParts(now);
        const [seq, previousEntry] = await Promise.all([
            getNextSequence("AUDIT_LOG_CHAIN"),
            AuditLog.findOne({ entry_hash: { $ne: "" } })
                .sort({ seq: -1, createdAt: -1 })
                .select("entry_hash")
                .lean(),
        ]);
        const prev_hash = previousEntry?.entry_hash || "GENESIS";
        const payloadToHash = JSON.stringify({
            seq,
            prev_hash,
            action: params.action,
            action_category: params.action_category,
            entity_type: params.entity_type,
            entity_id: params.entity_id,
            amount: params.amount || 0,
            operator_id: params.operator_id || "SYSTEM-PORTAL",
            created_date,
            created_time,
        });
        const entry_hash = crypto
            .createHash("sha256")
            .update(payloadToHash)
            .digest("hex");
        const log = new AuditLog({
            action: params.action,
            action_category: params.action_category,
            entity_type: params.entity_type,
            entity_id: params.entity_id,
            student_gr: params.student_gr || "",
            student_name: params.student_name || "",
            class_name: params.class_name || "",
            amount: params.amount || 0,
            operator_name: params.operator_name || "Portal Administrator",
            operator_id: params.operator_id || "SYSTEM-PORTAL",
            description: params.description,
            severity: params.severity || "Info",
            details: params.details || {},
            created_date,
            created_time,
            seq,
            prev_hash,
            entry_hash,
        });
        return await log.save();
    }
    catch (error) {
        console.error("Failed to record audit event:", error);
        return null;
    }
};
/**
 * Fetch paginated audit logs with safe regex escaping and non-clobbering $and filters
 */
export const fetchAuditLogs = async (params = {}) => {
    const { page, limit, skip } = parsePagination(params.page, params.limit, 10, 100);
    const andConditions = [];
    if (params.category && params.category !== "all") {
        andConditions.push({ action_category: params.category });
    }
    if (params.action && params.action !== "all") {
        andConditions.push({ action: params.action });
    }
    if (params.operator && params.operator !== "all") {
        const safeOp = new RegExp(escapeRegex(params.operator.trim()), "i");
        andConditions.push({
            $or: [{ operator_name: safeOp }, { operator_id: safeOp }],
        });
    }
    if (params.from_date || params.to_date) {
        const dateCond = {};
        if (params.from_date)
            dateCond.$gte = params.from_date.trim();
        if (params.to_date)
            dateCond.$lte = params.to_date.trim();
        andConditions.push({ created_date: dateCond });
    }
    if (params.q && params.q.trim()) {
        const qRegex = new RegExp(escapeRegex(params.q.trim()), "i");
        andConditions.push({
            $or: [
                { entity_id: qRegex },
                { student_gr: qRegex },
                { student_name: qRegex },
                { description: qRegex },
                { operator_name: qRegex },
                { operator_id: qRegex },
            ],
        });
    }
    const filter = andConditions.length > 0 ? { $and: andConditions } : {};
    const [rawLogs, totalCount, collectionCount] = await Promise.all([
        AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        AuditLog.countDocuments(filter),
        AuditLog.estimatedDocumentCount(),
    ]);
    const defaultCategories = [
        "Financial",
        "Billing",
        "Student_Lifecycle",
        "Administrative",
        "Faculty",
        "Attendance",
        "Payroll",
        "Security",
    ];
    const defaultActions = [
        "FEE_COLLECTION",
        "PAYMENT_REVERSAL",
        "VOUCHER_GENERATED",
        "BATCH_VOUCHERS_GENERATED",
        "VOUCHER_DELETED",
        "VOUCHER_BATCH_DELETED",
        "STUDENT_ADMISSION",
        "STUDENT_BATCH_IMPORT",
        "STUDENT_UPDATED",
        "STUDENT_LEFT",
        "STUDENT_REACTIVATED",
        "STUDENT_DELETED",
        "STUDENT_BATCH_DELETED",
        "TEACHER_CREATED",
        "TEACHER_BATCH_UPLOAD",
        "TEACHER_UPDATED",
        "TEACHER_LEFT",
        "TEACHER_REACTIVATED",
        "TEACHER_DELETED",
        "TEACHER_ATTENDANCE_MARKED",
        "TEACHER_ATTENDANCE_EXCEL_UPLOAD",
        "STUDENT_ATTENDANCE_MARKED",
        "STUDENT_ATTENDANCE_EXCEL_UPLOAD",
        "PAYROLL_GENERATED",
        "SALARY_DISBURSED",
        "EXPENSE_RECORDED",
        "EXPENSE_DUE_PAID",
        "EXPENSE_DELETED",
        "FEE_STRUCTURE_CREATED",
        "FEE_STRUCTURE_BATCH_IMPORT",
        "FEE_STRUCTURE_UPDATED",
        "FEE_STRUCTURE_DELETED",
        "FEE_STRUCTURE_BATCH_DELETED",
    ];
    const [dbCategories, dbActions, dbOperators] = await Promise.all([
        AuditLog.distinct("action_category").catch(() => []),
        AuditLog.distinct("action").catch(() => []),
        AuditLog.distinct("operator_name").catch(() => []),
    ]);
    const allCategories = Array.from(new Set([...defaultCategories, ...dbCategories])).filter(Boolean);
    const allActions = Array.from(new Set([...defaultActions, ...dbActions])).filter(Boolean);
    const allOperators = Array.from(new Set([...dbOperators])).filter(Boolean);
    // Only synthesize legacy events when the audit_logs collection itself is completely empty
    if (collectionCount === 0 && totalCount === 0 && andConditions.length === 0) {
        const [payments, paymentCount] = await Promise.all([
            FeePayment.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
            FeePayment.countDocuments({}),
        ]);
        if (paymentCount > 0) {
            const synthesized = payments.map((p) => ({
                _id: p._id,
                action: "FEE_COLLECTION",
                action_category: "Financial",
                entity_type: "FeePayment",
                entity_id: p.receipt_no,
                student_gr: p.gr_number,
                student_name: p.student_name,
                class_name: p.class_name,
                amount: p.amount_received,
                operator_name: p.recorded_by_name || "Not Recorded",
                operator_id: p.recorded_by_user_id || "—",
                description: `Official payment receipt #${p.receipt_no} issued for ${p.student_name} (${p.class_name}) - Voucher #${p.voucher_no}`,
                severity: "Success",
                details: {
                    voucher_no: p.voucher_no,
                    receipt_no: p.receipt_no,
                    payment_method: p.payment_method || "Cash",
                },
                created_date: p.payment_date,
                created_time: p.payment_time,
                createdAt: p.createdAt || new Date(),
            }));
            return {
                success: true,
                data: synthesized,
                total: paymentCount,
                page,
                limit,
                totalPages: Math.ceil(paymentCount / limit) || 1,
                count: synthesized.length,
                categories: allCategories,
                actions: allActions,
                operators: allOperators,
            };
        }
    }
    return {
        success: true,
        data: rawLogs,
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit) || 1,
        count: rawLogs.length,
        categories: allCategories,
        actions: allActions,
        operators: allOperators,
    };
};
/**
 * Helper: Verify sequential numbering per YYYYMM prefix (prevents cross-month masking)
 */
function auditGroupedSequence(ids, labelPrefix) {
    const duplicates = [];
    const seen = new Set();
    const byMonth = new Map();
    for (const rawId of ids) {
        if (!rawId)
            continue;
        const id = rawId.trim();
        if (seen.has(id)) {
            duplicates.push(id);
            continue;
        }
        seen.add(id);
        const match = /^([A-Z]+-\d{6})-(\d+)$/.exec(id);
        if (!match || !match[1] || !match[2])
            continue;
        const groupKey = match[1];
        const seq = Number.parseInt(match[2], 10);
        if (!Number.isFinite(seq))
            continue;
        const list = byMonth.get(groupKey) || [];
        list.push(seq);
        byMonth.set(groupKey, list);
    }
    const gaps = [];
    for (const [groupKey, nums] of byMonth.entries()) {
        nums.sort((a, b) => a - b);
        if (nums.length > 0 && nums[0] > 1) {
            gaps.push(`${groupKey}: missing initial sequence #1..#${nums[0] - 1}`);
        }
        for (let i = 0; i < nums.length - 1; i += 1) {
            const curr = nums[i];
            const next = nums[i + 1];
            if (next - curr > 1) {
                gaps.push(`${groupKey}: gap between #${curr} and #${next} (${labelPrefix})`);
            }
        }
    }
    return { gaps, duplicates };
}
/**
 * Verify per-month sequential numbering tamper-proof integrity for Vouchers and Receipts
 */
export const verifyIntegrityCheck = async () => {
    const [vouchers, receipts] = await Promise.all([
        FeeVoucher.find({}, { voucher_no: 1, _id: 0 }).lean(),
        FeePayment.find({}, { receipt_no: 1, _id: 0 }).lean(),
    ]);
    const vCheck = auditGroupedSequence(vouchers.map((v) => v.voucher_no), "Voucher");
    const rCheck = auditGroupedSequence(receipts.map((r) => r.receipt_no), "Receipt");
    const isVouchersTamperFree = vCheck.gaps.length === 0 && vCheck.duplicates.length === 0;
    const isReceiptsTamperFree = rCheck.gaps.length === 0 && rCheck.duplicates.length === 0;
    const isOverallTamperFree = isVouchersTamperFree && isReceiptsTamperFree;
    const result = {
        vouchers: {
            totalChecked: vouchers.length,
            gapsDetected: vCheck.gaps,
            duplicatesDetected: vCheck.duplicates,
            isTamperFree: isVouchersTamperFree,
        },
        receipts: {
            totalChecked: receipts.length,
            gapsDetected: rCheck.gaps,
            duplicatesDetected: rCheck.duplicates,
            isTamperFree: isReceiptsTamperFree,
        },
        overallStatus: isOverallTamperFree ? "VERIFIED_TAMPER_FREE" : "ANOMALY_DETECTED",
        checkedAt: new Date().toISOString(),
    };
    return {
        success: true,
        result,
    };
};
/**
 * Aggregate comprehensive audit statistics & real sequential integrity status
 */
export const fetchAuditStats = async () => {
    const [totalAuditLogs, totalPayments, totalVouchers, studentStatsAgg, teacherStatsAgg, totalTeacherAtt, totalStudentAtt, totalSalarySlips, totalExpenses, paymentAgg, salaryAgg, expenseAgg, reversalAgg, staffAgg, categoryAgg, integrityRes,] = await Promise.all([
        AuditLog.countDocuments(),
        FeePayment.countDocuments({ status: { $ne: "Reversed" } }),
        FeeVoucher.countDocuments(),
        Student.aggregate([
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    active: { $sum: { $cond: [{ $eq: ["$status", "Active"] }, 1, 0] } },
                    left: { $sum: { $cond: [{ $eq: ["$status", "Left"] }, 1, 0] } },
                },
            },
        ]),
        Teacher.aggregate([
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    active: { $sum: { $cond: [{ $eq: ["$status", "Active"] }, 1, 0] } },
                },
            },
        ]),
        Attendance.countDocuments(),
        StudentAttendance.countDocuments(),
        Salary.countDocuments(),
        Expense.countDocuments(),
        FeePayment.aggregate([
            { $match: { status: { $ne: "Reversed" } } },
            { $group: { _id: null, totalAmount: { $sum: "$amount_received" } } },
        ]),
        Salary.aggregate([
            { $group: { _id: null, totalSalary: { $sum: "$amount_paid" } } },
        ]),
        Expense.aggregate([
            { $group: { _id: null, totalExpenses: { $sum: "$paid_amount" } } },
        ]),
        FeeVoucher.aggregate([
            { $match: { is_reversed: true } },
            {
                $group: {
                    _id: null,
                    totalReversed: {
                        $sum: { $ifNull: ["$total_payable", "$total_payable_before_due"] },
                    },
                    count: { $sum: 1 },
                },
            },
        ]),
        FeePayment.aggregate([
            { $match: { status: { $ne: "Reversed" } } },
            {
                $group: {
                    _id: { name: "$recorded_by_name", id: "$recorded_by_user_id" },
                    count: { $sum: 1 },
                    volume: { $sum: "$amount_received" },
                },
            },
            { $sort: { count: -1 } },
        ]),
        AuditLog.aggregate([
            { $group: { _id: "$action_category", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]),
        verifyIntegrityCheck(),
    ]);
    const totalStudents = studentStatsAgg[0]?.total || 0;
    const activeStudents = studentStatsAgg[0]?.active || 0;
    const leftStudents = studentStatsAgg[0]?.left || 0;
    const totalTeachers = teacherStatsAgg[0]?.total || 0;
    const activeTeachers = teacherStatsAgg[0]?.active || 0;
    const totalCollectedVolume = paymentAgg[0]?.totalAmount || 0;
    const totalSalaryDisbursed = salaryAgg[0]?.totalSalary || 0;
    const totalExpensesVolume = expenseAgg[0]?.totalExpenses || 0;
    const totalReversedVolume = reversalAgg[0]?.totalReversed || 0;
    const reversalsCount = reversalAgg[0]?.count || 0;
    const totalFinancialVolume = totalCollectedVolume + totalSalaryDisbursed + totalExpensesVolume;
    const totalAttendanceAudited = totalTeacherAtt + totalStudentAtt;
    const staffSummary = staffAgg.map((s) => ({
        name: s._id?.name || "Portal Administrator",
        userId: s._id?.id || "SYSTEM-PORTAL",
        transactionsCount: s.count,
        volume: s.volume,
    }));
    // Honest category counts from AuditLog (without double-adding raw collection counts)
    const categoryBreakdown = categoryAgg
        .filter((c) => Boolean(c._id))
        .map((c) => ({
        _id: c._id,
        count: c.count,
    }));
    const integrityPassed = integrityRes.result.overallStatus === "VERIFIED_TAMPER_FREE";
    return {
        totalEvents: totalAuditLogs,
        totalAuditLogs,
        totalTransactions: totalPayments + totalSalarySlips + totalExpenses,
        totalFinancialVolume,
        totalCollectedVolume,
        totalSalaryDisbursed,
        totalExpensesVolume,
        financialEvents: totalPayments + totalSalarySlips + totalExpenses,
        reversalCount: reversalsCount,
        reversalsCount,
        reversalAmount: totalReversedVolume,
        totalReversedVolume,
        totalVouchersGenerated: totalVouchers,
        totalVouchersAudited: totalVouchers,
        totalRegisteredStudents: totalStudents,
        activeStudents,
        leftStudents,
        totalTeachers,
        activeTeachers,
        totalAttendanceAudited,
        activeStaffCount: staffSummary.length,
        staffBreakdown: staffSummary,
        operators: staffSummary.map((s) => ({
            name: s.name,
            id: s.userId,
            totalTransactions: s.transactionsCount,
            totalAmountCollected: s.volume,
        })),
        categoryBreakdown,
        integrityStatus: {
            status: integrityPassed ? "Verified" : "Anomaly Detected",
            sequentialAuditPassed: integrityPassed,
            tamperDetected: !integrityPassed,
            lastAuditCheck: integrityRes.result.checkedAt,
        },
    };
};
//# sourceMappingURL=audit.service.js.map