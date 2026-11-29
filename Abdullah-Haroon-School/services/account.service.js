import { Salary } from "../models/salary.model.js";
import { Expense } from "../models/expense.model.js";
import { Teacher } from "../models/teacher.model.js";
import { FeePayment } from "../models/payment.model.js";
import { recordAuditEvent } from "./audit.service.js";
import { escapeRegex, parseNumber } from "../utils/parsers.js";
/**
 * Generate sequential salary slip number e.g. SAL-YYYYMM-001
 */
export const getNextSalarySlipNo = async (month) => {
    const cleanMonth = month.replace(/[^0-9]/g, ""); // e.g. 202411
    const prefix = `SAL-${cleanMonth}`;
    const latest = await Salary.findOne({ salary_slip_no: new RegExp(`^${prefix}-\\d+$`) })
        .sort({ salary_slip_no: -1 })
        .lean();
    if (!latest) {
        return `${prefix}-001`;
    }
    const match = latest.salary_slip_no.match(/(\d+)$/);
    if (match && match[1]) {
        const nextSeq = parseInt(match[1], 10) + 1;
        return `${prefix}-${String(nextSeq).padStart(3, "0")}`;
    }
    return `${prefix}-001`;
};
/**
 * Generate sequential expense voucher number e.g. EXP-YYYYMM-001
 */
export const getNextExpenseVoucherNo = async () => {
    const now = new Date();
    const yyyymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
    const prefix = `EXP-${yyyymm}`;
    const latest = await Expense.findOne({ voucher_no: new RegExp(`^${prefix}-\\d+$`) })
        .sort({ voucher_no: -1 })
        .lean();
    if (!latest) {
        return `${prefix}-001`;
    }
    const match = latest.voucher_no.match(/(\d+)$/);
    if (match && match[1]) {
        const nextSeq = parseInt(match[1], 10) + 1;
        return `${prefix}-${String(nextSeq).padStart(3, "0")}`;
    }
    return `${prefix}-001`;
};
/**
 * Bulk generate monthly salary slips for all active teachers
 */
export const generateMonthlySalaries = async (month, operator = "Miss Hina") => {
    if (!month || !month.match(/^\d{4}-\d{2}$/)) {
        month = new Date().toISOString().substring(0, 7);
    }
    const activeTeachers = await Teacher.find({ status: "Active" }).sort({ teacher_id: 1 }).lean();
    let generatedCount = 0;
    let skippedCount = 0;
    let totalPayrollGenerated = 0;
    const createdSlips = [];
    for (const teacher of activeTeachers) {
        const existing = await Salary.findOne({
            salary_month: month,
            teacher_id: teacher.teacher_id,
        });
        if (existing) {
            skippedCount++;
            continue;
        }
        const salary_slip_no = await getNextSalarySlipNo(month);
        const base_salary = teacher.monthly_base_salary || 0;
        const allowances = 0;
        const deductions = 0;
        const net_salary = base_salary + allowances - deductions;
        const salary = new Salary({
            salary_slip_no,
            teacher_id: teacher.teacher_id,
            teacher_name: teacher.name,
            designation: teacher.designation,
            salary_month: month,
            base_salary,
            allowances,
            deductions,
            net_salary,
            payment_status: "Unpaid",
            amount_paid: 0,
            balance_due: net_salary,
            payment_date: null,
            notes: `Monthly payroll generation for ${month}`,
        });
        const saved = await salary.save();
        createdSlips.push(saved);
        generatedCount++;
        totalPayrollGenerated += net_salary;
    }
    // Audit log
    if (generatedCount > 0) {
        recordAuditEvent({
            action: "PAYROLL_GENERATED",
            action_category: "Financial",
            entity_type: "Salary",
            entity_id: `PAYROLL-${month}`,
            amount: totalPayrollGenerated,
            operator_name: operator,
            operator_id: "USR-102",
            description: `Monthly payroll generated for ${month}: ${generatedCount} teacher slips created, total volume PKR ${totalPayrollGenerated}.`,
            severity: "Info",
            details: { month, generatedCount, skippedCount, totalPayrollGenerated },
        }).catch(() => { });
    }
    return {
        success: true,
        message: `Generated ${generatedCount} salary slip(s) for ${month}. (${skippedCount} already existed).`,
        month,
        generatedCount,
        skippedCount,
        totalPayrollGenerated,
        data: createdSlips,
    };
};
/**
 * Fetch paginated salary slips with search & filters
 */
export const fetchSalaries = async (params = {}) => {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 10);
    const skip = (page - 1) * limit;
    const query = {};
    if (params.month && params.month.toLowerCase() !== "all") {
        query.salary_month = params.month.trim();
    }
    if (params.status && params.status.toLowerCase() !== "all") {
        query.payment_status = params.status;
    }
    if (params.teacher_id && params.teacher_id.trim()) {
        query.teacher_id = params.teacher_id.trim();
    }
    if (params.q && params.q.trim()) {
        const safeQ = escapeRegex(params.q.trim());
        query.$or = [
            { salary_slip_no: { $regex: safeQ, $options: "i" } },
            { teacher_id: { $regex: safeQ, $options: "i" } },
            { teacher_name: { $regex: safeQ, $options: "i" } },
            { designation: { $regex: safeQ, $options: "i" } },
        ];
    }
    const [data, total] = await Promise.all([
        Salary.find(query).sort({ salary_month: -1, teacher_id: 1 }).skip(skip).limit(limit).lean(),
        Salary.countDocuments(query),
    ]);
    return {
        success: true,
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
        count: data.length,
    };
};
/**
 * Disburse full or partial salary payment to teacher
 */
export const disburseSalary = async (idOrSlipNo, payload) => {
    let filter = { salary_slip_no: idOrSlipNo.trim() };
    if (idOrSlipNo.match(/^[0-9a-fA-F]{24}$/)) {
        filter = { _id: idOrSlipNo };
    }
    const salary = await Salary.findOne(filter);
    if (!salary) {
        return {
            success: false,
            message: `Salary slip with identifier "${idOrSlipNo}" not found.`,
            data: null,
        };
    }
    const payAmount = Math.max(0, parseNumber(payload.amount_paid, salary.net_salary));
    const newAmountPaid = (salary.amount_paid || 0) + payAmount;
    const newBalanceDue = Math.max(0, salary.net_salary - newAmountPaid);
    const newStatus = newBalanceDue === 0 ? "Paid" : "Partial";
    const operator = payload.operator || "Miss Hina";
    salary.amount_paid = newAmountPaid;
    salary.balance_due = newBalanceDue;
    salary.payment_status = newStatus;
    salary.payment_date = new Date();
    salary.payment_method = payload.payment_method || "Cash";
    salary.reference_no = payload.reference_no || "";
    salary.paid_by = operator;
    if (payload.notes)
        salary.notes = payload.notes;
    const saved = await salary.save();
    // Audit Log
    recordAuditEvent({
        action: "SALARY_DISBURSED",
        action_category: "Financial",
        entity_type: "Salary",
        entity_id: saved.salary_slip_no,
        amount: payAmount,
        operator_name: operator,
        operator_id: "USR-102",
        description: `Salary payment of PKR ${payAmount} disbursed to ${saved.teacher_name} (${saved.teacher_id}) for ${saved.salary_month}. Status: ${newStatus}.`,
        severity: "Success",
        details: {
            salary_slip_no: saved.salary_slip_no,
            teacher_id: saved.teacher_id,
            teacher_name: saved.teacher_name,
            month: saved.salary_month,
            amount_paid: payAmount,
            balance_due: newBalanceDue,
            payment_method: saved.payment_method,
        },
    }).catch(() => { });
    return {
        success: true,
        message: `Payment of PKR ${payAmount} recorded for ${saved.teacher_name}. Status: ${newStatus}.`,
        data: saved,
    };
};
/**
 * Record a school expense or operational due
 */
export const createExpense = async (payload, operator = "Miss Hina") => {
    const voucher_no = payload.voucher_no?.trim() || (await getNextExpenseVoucherNo());
    const amount = Math.max(0, parseNumber(payload.amount, 0));
    const status = payload.status || "Paid";
    const paid_amount = status === "Paid" ? amount : Math.max(0, parseNumber(payload.paid_amount, 0));
    const balance_due = Math.max(0, amount - paid_amount);
    const expense = new Expense({
        voucher_no,
        title: payload.title.trim(),
        category: payload.category || "Other",
        expense_type: payload.expense_type || "Operational_Expense",
        amount,
        status: balance_due === 0 ? "Paid" : status === "Pending" ? "Pending" : "Partial",
        paid_amount,
        balance_due,
        due_date: payload.due_date ? new Date(payload.due_date) : null,
        payment_date: status === "Pending" && paid_amount === 0 ? null : new Date(),
        payment_method: payload.payment_method || "Cash",
        paid_to: payload.paid_to?.trim() || "",
        receipt_invoice_no: payload.receipt_invoice_no?.trim() || "",
        recorded_by: operator,
        notes: payload.notes || "",
    });
    const saved = await expense.save();
    // Audit log
    recordAuditEvent({
        action: "EXPENSE_RECORDED",
        action_category: "Financial",
        entity_type: "Expense",
        entity_id: saved.voucher_no,
        amount: saved.paid_amount,
        operator_name: operator,
        operator_id: "USR-102",
        description: `Expense #${saved.voucher_no} ("${saved.title}") recorded. Total: PKR ${saved.amount}, Paid: PKR ${saved.paid_amount}, Due: PKR ${saved.balance_due}.`,
        severity: saved.status === "Paid" ? "Info" : "Warning",
        details: {
            voucher_no: saved.voucher_no,
            title: saved.title,
            category: saved.category,
            amount: saved.amount,
            status: saved.status,
        },
    }).catch(() => { });
    return {
        success: true,
        message: `Expense "${saved.title}" (Voucher #${saved.voucher_no}) successfully recorded.`,
        data: saved,
    };
};
/**
 * Fetch paginated expenses with filters
 */
export const fetchExpenses = async (params = {}) => {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 10);
    const skip = (page - 1) * limit;
    const query = {};
    if (params.category && params.category.toLowerCase() !== "all") {
        query.category = params.category;
    }
    if (params.status && params.status.toLowerCase() !== "all") {
        query.status = params.status;
    }
    if (params.expense_type && params.expense_type.toLowerCase() !== "all") {
        query.expense_type = params.expense_type;
    }
    if (params.from_date || params.to_date) {
        query.payment_date = {};
        if (params.from_date)
            query.payment_date.$gte = new Date(params.from_date);
        if (params.to_date)
            query.payment_date.$lte = new Date(params.to_date);
    }
    if (params.q && params.q.trim()) {
        const safeQ = escapeRegex(params.q.trim());
        query.$or = [
            { voucher_no: { $regex: safeQ, $options: "i" } },
            { title: { $regex: safeQ, $options: "i" } },
            { paid_to: { $regex: safeQ, $options: "i" } },
            { receipt_invoice_no: { $regex: safeQ, $options: "i" } },
            { notes: { $regex: safeQ, $options: "i" } },
        ];
    }
    const [data, total] = await Promise.all([
        Expense.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Expense.countDocuments(query),
    ]);
    return {
        success: true,
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
        count: data.length,
    };
};
/**
 * Pay outstanding due on an expense voucher
 */
export const payExpenseDue = async (expenseId, payload, operator = "Miss Hina") => {
    const expense = await Expense.findById(expenseId);
    if (!expense) {
        return {
            success: false,
            message: "Expense record not found.",
            data: null,
        };
    }
    const payAmount = Math.max(0, parseNumber(payload.amount_paid, expense.balance_due));
    const newPaidAmount = (expense.paid_amount || 0) + payAmount;
    const newBalanceDue = Math.max(0, expense.amount - newPaidAmount);
    const newStatus = newBalanceDue === 0 ? "Paid" : "Partial";
    expense.paid_amount = newPaidAmount;
    expense.balance_due = newBalanceDue;
    expense.status = newStatus;
    expense.payment_date = new Date();
    if (payload.payment_method)
        expense.payment_method = payload.payment_method;
    if (payload.notes)
        expense.notes = (expense.notes ? expense.notes + "\n" : "") + payload.notes;
    const saved = await expense.save();
    // Audit log
    recordAuditEvent({
        action: "EXPENSE_DUE_PAID",
        action_category: "Financial",
        entity_type: "Expense",
        entity_id: saved.voucher_no,
        amount: payAmount,
        operator_name: operator,
        operator_id: "USR-102",
        description: `Payment of PKR ${payAmount} cleared for expense #${saved.voucher_no} ("${saved.title}"). Status: ${newStatus}.`,
        severity: "Success",
    }).catch(() => { });
    return {
        success: true,
        message: `Payment of PKR ${payAmount} cleared. Status: ${newStatus}.`,
        data: saved,
    };
};
/**
 * Delete expense record
 */
export const deleteExpense = async (expenseId, operator = "Miss Hina") => {
    const deleted = await Expense.findByIdAndDelete(expenseId);
    if (!deleted) {
        return {
            success: false,
            message: "Expense record not found.",
            data: null,
        };
    }
    // Audit log
    recordAuditEvent({
        action: "EXPENSE_DELETED",
        action_category: "Financial",
        entity_type: "Expense",
        entity_id: deleted.voucher_no,
        operator_name: operator,
        operator_id: "USR-102",
        description: `Expense #${deleted.voucher_no} ("${deleted.title}") deleted from system.`,
        severity: "Critical",
    }).catch(() => { });
    return {
        success: true,
        message: `Expense #${deleted.voucher_no} successfully deleted.`,
        data: deleted,
    };
};
/**
 * Compute executive accounts overview: Incomes, Salaries, General Expenses, Net Balance, and Dues
 */
export const computeAccountsOverview = async () => {
    const [feeIncomeAgg, salaryAgg, expenseAgg, categoryBreakdown,] = await Promise.all([
        FeePayment.aggregate([
            { $group: { _id: null, totalCollected: { $sum: "$amount_received" } } },
        ]),
        Salary.aggregate([
            {
                $group: {
                    _id: null,
                    totalPaid: { $sum: "$amount_paid" },
                    totalPending: { $sum: "$balance_due" },
                    totalCommitted: { $sum: "$net_salary" },
                },
            },
        ]),
        Expense.aggregate([
            {
                $group: {
                    _id: null,
                    totalPaid: { $sum: "$paid_amount" },
                    totalPending: { $sum: "$balance_due" },
                    totalCommitted: { $sum: "$amount" },
                },
            },
        ]),
        Expense.aggregate([
            { $group: { _id: "$category", totalAmount: { $sum: "$amount" }, count: { $sum: 1 } } },
            { $sort: { totalAmount: -1 } },
        ]),
    ]);
    const totalFeeIncome = feeIncomeAgg[0]?.totalCollected || 0;
    const totalSalariesPaid = salaryAgg[0]?.totalPaid || 0;
    const pendingSalariesDue = salaryAgg[0]?.totalPending || 0;
    const totalExpensesPaid = expenseAgg[0]?.totalPaid || 0;
    const pendingExpensesDue = expenseAgg[0]?.totalPending || 0;
    const totalDisbursed = totalSalariesPaid + totalExpensesPaid;
    const totalOutstandingDues = pendingSalariesDue + pendingExpensesDue;
    const netOperatingBalance = totalFeeIncome - totalDisbursed;
    return {
        incomes: {
            totalFeeIncome,
            otherIncome: 0,
            totalIncome: totalFeeIncome,
        },
        expenses: {
            salariesPaid: totalSalariesPaid,
            generalExpensesPaid: totalExpensesPaid,
            totalDisbursed,
        },
        dues: {
            pendingSalariesDue,
            pendingExpensesDue,
            totalOutstandingDues,
        },
        netOperatingBalance,
        categoryBreakdown,
    };
};
//# sourceMappingURL=account.service.js.map