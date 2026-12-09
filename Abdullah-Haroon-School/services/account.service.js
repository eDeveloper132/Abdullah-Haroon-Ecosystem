import { Salary } from "../models/salary.model.js";
import { Expense } from "../models/expense.model.js";
import { Teacher } from "../models/teacher.model.js";
import { FeePayment } from "../models/payment.model.js";
import { findTrueMaxSuffix, getNextSequence, reserveSequenceBlock, } from "../models/counter.model.js";
import { recordAuditEvent } from "./audit.service.js";
import { escapeRegex, getKarachiDateTimeParts, isValidBillingMonth, parseEndOfDayDate, parseNumber, parsePagination, } from "../utils/parsers.js";
/**
 * Generate sequential salary slip number e.g. SAL-YYYYMM-001 using atomic counter
 */
export const getNextSalarySlipNo = async (month) => {
    const cleanMonth = month.replace(/[^0-9]/g, "");
    const prefix = `SAL-${cleanMonth}`;
    const existingMax = await findTrueMaxSuffix(Salary, "salary_slip_no", new RegExp(`^${prefix}-\\d+$`));
    const nextSeq = await getNextSequence(prefix, existingMax);
    return `${prefix}-${String(nextSeq).padStart(3, "0")}`;
};
/**
 * Generate sequential expense voucher number e.g. EXP-YYYYMM-001 using atomic counter
 */
export const getNextExpenseVoucherNo = async () => {
    const { yearMonth } = getKarachiDateTimeParts();
    const prefix = `EXP-${yearMonth}`;
    const existingMax = await findTrueMaxSuffix(Expense, "voucher_no", new RegExp(`^${prefix}-\\d+$`));
    const nextSeq = await getNextSequence(prefix, existingMax);
    return `${prefix}-${String(nextSeq).padStart(3, "0")}`;
};
/**
 * Bulk generate monthly salary slips for all active teachers (no N+1 queries, atomic sequence block)
 */
export const generateMonthlySalaries = async (month, operator = "Portal Administrator", operatorId = "SYSTEM-PORTAL") => {
    const validMonth = isValidBillingMonth(month)
        ? month.trim()
        : getKarachiDateTimeParts().billingMonth;
    const [activeTeachers, existingSlips] = await Promise.all([
        Teacher.find({ status: "Active" }).sort({ teacher_id: 1 }).lean(),
        Salary.find({ salary_month: validMonth }).select("teacher_id").lean(),
    ]);
    const existingTeacherIds = new Set(existingSlips.map((s) => s.teacher_id));
    const teachersToBill = activeTeachers.filter((t) => !existingTeacherIds.has(t.teacher_id));
    const skippedCount = activeTeachers.length - teachersToBill.length;
    if (teachersToBill.length === 0) {
        return {
            success: true,
            message: `Generated 0 salary slip(s) for ${validMonth}. (${skippedCount} already existed).`,
            month: validMonth,
            generatedCount: 0,
            skippedCount,
            totalPayrollGenerated: 0,
            data: [],
        };
    }
    const cleanMonth = validMonth.replace(/[^0-9]/g, "");
    const prefix = `SAL-${cleanMonth}`;
    const existingMax = await findTrueMaxSuffix(Salary, "salary_slip_no", new RegExp(`^${prefix}-\\d+$`));
    const startSeq = await reserveSequenceBlock(prefix, teachersToBill.length, existingMax);
    let totalPayrollGenerated = 0;
    const docsToInsert = teachersToBill.map((teacher, idx) => {
        const salary_slip_no = `${prefix}-${String(startSeq + idx).padStart(3, "0")}`;
        const base_salary = Math.max(0, Number(teacher.monthly_base_salary) || 0);
        const allowances = 0;
        const deductions = 0;
        const net_salary = base_salary + allowances - deductions;
        totalPayrollGenerated += net_salary;
        return {
            salary_slip_no,
            teacher_id: teacher.teacher_id,
            teacher_name: teacher.name,
            designation: teacher.designation,
            salary_month: validMonth,
            base_salary,
            allowances,
            deductions,
            net_salary,
            payment_status: "Unpaid",
            amount_paid: 0,
            balance_due: net_salary,
            payment_date: null,
            notes: `Monthly payroll generation for ${validMonth}`,
        };
    });
    const createdSlips = (await Salary.insertMany(docsToInsert, {
        ordered: false,
    }));
    const generatedCount = createdSlips.length;
    if (generatedCount > 0) {
        await recordAuditEvent({
            action: "PAYROLL_GENERATED",
            action_category: "Payroll",
            entity_type: "Salary",
            entity_id: `PAYROLL-${validMonth}`,
            amount: totalPayrollGenerated,
            operator_name: operator,
            operator_id: operatorId,
            description: `Monthly payroll generated for ${validMonth}: ${generatedCount} teacher slips created, total volume PKR ${totalPayrollGenerated}.`,
            severity: "Info",
            details: {
                month: validMonth,
                generatedCount,
                skippedCount,
                totalPayrollGenerated,
            },
        });
    }
    return {
        success: true,
        message: `Generated ${generatedCount} salary slip(s) for ${validMonth}. (${skippedCount} already existed).`,
        month: validMonth,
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
    const { page, limit, skip } = parsePagination(params.page, params.limit, 10, 100);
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
        Salary.find(query)
            .sort({ salary_month: -1, teacher_id: 1 })
            .skip(skip)
            .limit(limit)
            .lean(),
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
 * - Blocks already-Paid slips, <= 0 payments, and overpayments (> balance_due)
 */
export const disburseSalary = async (idOrSlipNo, payload) => {
    const trimmed = String(idOrSlipNo || "").trim();
    const filter = /^[0-9a-fA-F]{24}$/.test(trimmed)
        ? { _id: trimmed }
        : { salary_slip_no: trimmed };
    const salary = await Salary.findOne(filter);
    if (!salary) {
        return {
            success: false,
            statusCode: 404,
            message: `Salary slip with identifier "${trimmed}" not found.`,
            data: null,
        };
    }
    const currentDue = Math.max(0, salary.balance_due ?? salary.net_salary - (salary.amount_paid || 0));
    if (salary.payment_status === "Paid" || currentDue <= 0) {
        return {
            success: false,
            statusCode: 409,
            message: `Salary slip ${salary.salary_slip_no} is already fully paid.`,
            data: salary,
        };
    }
    const rawPay = payload.amount_paid !== undefined && payload.amount_paid !== null
        ? parseNumber(payload.amount_paid, NaN)
        : currentDue;
    if (!Number.isFinite(rawPay) || rawPay <= 0) {
        return {
            success: false,
            statusCode: 400,
            message: "Disbursal amount must be a valid number greater than 0.",
            data: null,
        };
    }
    const payAmount = Math.round(rawPay * 100) / 100;
    if (payAmount > currentDue) {
        return {
            success: false,
            statusCode: 400,
            message: `Disbursal amount (PKR ${payAmount}) exceeds remaining salary balance due (PKR ${currentDue}).`,
            data: null,
        };
    }
    const newAmountPaid = Math.round(((salary.amount_paid || 0) + payAmount) * 100) / 100;
    const newBalanceDue = Math.max(0, Math.round((salary.net_salary - newAmountPaid) * 100) / 100);
    const newStatus = newBalanceDue === 0 ? "Paid" : "Partial";
    const operator = payload.operator || "Portal Administrator";
    const operatorId = payload.operatorId || "SYSTEM-PORTAL";
    salary.amount_paid = newAmountPaid;
    salary.balance_due = newBalanceDue;
    salary.payment_status = newStatus;
    salary.payment_date = new Date();
    salary.payment_method = payload.payment_method || "Cash";
    salary.reference_no = String(payload.reference_no || "").trim();
    salary.paid_by = operator;
    if (payload.notes)
        salary.notes = String(payload.notes).trim();
    const saved = await salary.save();
    await recordAuditEvent({
        action: "SALARY_DISBURSED",
        action_category: "Payroll",
        entity_type: "Salary",
        entity_id: saved.salary_slip_no,
        amount: payAmount,
        operator_name: operator,
        operator_id: operatorId,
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
    });
    return {
        success: true,
        message: `Payment of PKR ${payAmount} recorded for ${saved.teacher_name}. Status: ${newStatus}.`,
        data: saved,
    };
};
/**
 * Record a school expense or operational due with strict amount & status validation
 */
export const createExpense = async (payload, operator = "Portal Administrator", operatorId = "SYSTEM-PORTAL") => {
    const title = String(payload.title || "").trim();
    if (!title) {
        return {
            success: false,
            statusCode: 400,
            message: "Expense title is required.",
            data: null,
        };
    }
    const amount = parseNumber(payload.amount, NaN);
    if (!Number.isFinite(amount) || amount <= 0) {
        return {
            success: false,
            statusCode: 400,
            message: "Expense amount must be a valid number greater than 0.",
            data: null,
        };
    }
    const status = payload.status || "Paid";
    let paid_amount = 0;
    if (status === "Paid") {
        paid_amount = amount;
    }
    else if (status === "Pending") {
        paid_amount = 0;
    }
    else if (status === "Partial") {
        const parsedPaid = parseNumber(payload.paid_amount, NaN);
        if (!Number.isFinite(parsedPaid) || parsedPaid <= 0 || parsedPaid >= amount) {
            return {
                success: false,
                statusCode: 400,
                message: "For Partial expenses, paid_amount must be greater than 0 and less than total amount.",
                data: null,
            };
        }
        paid_amount = Math.round(parsedPaid * 100) / 100;
    }
    const roundedAmount = Math.round(amount * 100) / 100;
    const balance_due = Math.max(0, Math.round((roundedAmount - paid_amount) * 100) / 100);
    const voucher_no = payload.voucher_no?.trim() || (await getNextExpenseVoucherNo());
    const expense = new Expense({
        voucher_no,
        title,
        category: payload.category || "Other",
        expense_type: payload.expense_type || "Operational_Expense",
        amount: roundedAmount,
        status: balance_due === 0 ? "Paid" : status === "Pending" ? "Pending" : "Partial",
        paid_amount,
        balance_due,
        due_date: payload.due_date ? new Date(payload.due_date) : null,
        payment_date: status === "Pending" ? null : new Date(),
        payment_method: payload.payment_method || "Cash",
        paid_to: payload.paid_to?.trim() || "",
        receipt_invoice_no: payload.receipt_invoice_no?.trim() || "",
        recorded_by: operator,
        notes: payload.notes || "",
    });
    const saved = await expense.save();
    await recordAuditEvent({
        action: "EXPENSE_RECORDED",
        action_category: "Financial",
        entity_type: "Expense",
        entity_id: saved.voucher_no,
        amount: saved.paid_amount,
        operator_name: operator,
        operator_id: operatorId,
        description: `Expense #${saved.voucher_no} ("${saved.title}") recorded. Total: PKR ${saved.amount}, Paid: PKR ${saved.paid_amount}, Due: PKR ${saved.balance_due}.`,
        severity: saved.status === "Paid" ? "Info" : "Warning",
        details: {
            voucher_no: saved.voucher_no,
            title: saved.title,
            category: saved.category,
            amount: saved.amount,
            status: saved.status,
        },
    });
    return {
        success: true,
        message: `Expense "${saved.title}" (Voucher #${saved.voucher_no}) successfully recorded.`,
        data: saved,
    };
};
/**
 * Fetch paginated expenses with filters (inclusive end-of-day to_date)
 */
export const fetchExpenses = async (params = {}) => {
    const { page, limit, skip } = parsePagination(params.page, params.limit, 10, 100);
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
        const dateRange = {};
        if (params.from_date) {
            const d = new Date(params.from_date);
            if (!isNaN(d.getTime()))
                dateRange.$gte = d;
        }
        if (params.to_date) {
            const end = parseEndOfDayDate(params.to_date);
            if (end)
                dateRange.$lte = end;
        }
        if (Object.keys(dateRange).length > 0) {
            query.payment_date = dateRange;
        }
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
 * Pay outstanding due on an expense voucher (supports ObjectId or voucher_no, blocks overpayment)
 */
export const payExpenseDue = async (expenseId, payload, operator = "Portal Administrator", operatorId = "SYSTEM-PORTAL") => {
    const trimmed = String(expenseId || "").trim();
    const filter = /^[0-9a-fA-F]{24}$/.test(trimmed)
        ? { _id: trimmed }
        : { voucher_no: trimmed };
    const expense = await Expense.findOne(filter);
    if (!expense) {
        return {
            success: false,
            statusCode: 404,
            message: "Expense record not found.",
            data: null,
        };
    }
    const currentDue = Math.max(0, expense.balance_due ?? expense.amount - (expense.paid_amount || 0));
    if (expense.status === "Paid" || currentDue <= 0) {
        return {
            success: false,
            statusCode: 409,
            message: `Expense #${expense.voucher_no} is already fully paid.`,
            data: expense,
        };
    }
    const rawPay = payload.amount_paid !== undefined && payload.amount_paid !== null
        ? parseNumber(payload.amount_paid, NaN)
        : currentDue;
    if (!Number.isFinite(rawPay) || rawPay <= 0) {
        return {
            success: false,
            statusCode: 400,
            message: "Payment amount must be a valid number greater than 0.",
            data: null,
        };
    }
    const payAmount = Math.round(rawPay * 100) / 100;
    if (payAmount > currentDue) {
        return {
            success: false,
            statusCode: 400,
            message: `Payment amount (PKR ${payAmount}) exceeds remaining due (PKR ${currentDue}).`,
            data: null,
        };
    }
    const newPaidAmount = Math.round(((expense.paid_amount || 0) + payAmount) * 100) / 100;
    const newBalanceDue = Math.max(0, Math.round((expense.amount - newPaidAmount) * 100) / 100);
    const newStatus = newBalanceDue === 0 ? "Paid" : "Partial";
    expense.paid_amount = newPaidAmount;
    expense.balance_due = newBalanceDue;
    expense.status = newStatus;
    expense.payment_date = new Date();
    if (payload.payment_method)
        expense.payment_method = payload.payment_method;
    if (payload.notes) {
        expense.notes = (expense.notes ? expense.notes + "\n" : "") + String(payload.notes).trim();
    }
    const saved = await expense.save();
    await recordAuditEvent({
        action: "EXPENSE_DUE_PAID",
        action_category: "Financial",
        entity_type: "Expense",
        entity_id: saved.voucher_no,
        amount: payAmount,
        operator_name: operator,
        operator_id: operatorId,
        description: `Payment of PKR ${payAmount} cleared for expense #${saved.voucher_no} ("${saved.title}"). Status: ${newStatus}.`,
        severity: "Success",
    });
    return {
        success: true,
        message: `Payment of PKR ${payAmount} cleared. Status: ${newStatus}.`,
        data: saved,
    };
};
/**
 * Delete Pending (unpaid) expense record; protects Paid/Partial expenses from financial tampering
 */
export const deleteExpense = async (expenseId, operator = "Portal Administrator", operatorId = "SYSTEM-PORTAL") => {
    const trimmed = String(expenseId || "").trim();
    const filter = /^[0-9a-fA-F]{24}$/.test(trimmed)
        ? { _id: trimmed }
        : { voucher_no: trimmed };
    const existing = await Expense.findOne(filter);
    if (!existing) {
        return {
            success: false,
            statusCode: 404,
            message: "Expense record not found.",
            data: null,
        };
    }
    if (existing.status === "Paid" || existing.status === "Partial" || existing.paid_amount > 0) {
        return {
            success: false,
            statusCode: 409,
            message: `Cannot delete ${existing.status} expense #${existing.voucher_no} with recorded disbursements (PKR ${existing.paid_amount}).`,
            data: null,
        };
    }
    await Expense.deleteOne({ _id: existing._id });
    await recordAuditEvent({
        action: "EXPENSE_DELETED",
        action_category: "Financial",
        entity_type: "Expense",
        entity_id: existing.voucher_no,
        operator_name: operator,
        operator_id: operatorId,
        description: `Pending expense #${existing.voucher_no} ("${existing.title}") deleted from system.`,
        severity: "Critical",
    });
    return {
        success: true,
        message: `Expense #${existing.voucher_no} successfully deleted.`,
        data: existing,
    };
};
/**
 * Compute executive accounts overview: Incomes (excluding reversed payments), Salaries, General Expenses, Net Balance, and Dues
 */
export const computeAccountsOverview = async () => {
    const [feeIncomeAgg, salaryAgg, expenseAgg, categoryBreakdown] = await Promise.all([
        FeePayment.aggregate([
            { $match: { status: { $ne: "Reversed" } } },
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
            {
                $group: {
                    _id: "$category",
                    totalAmount: { $sum: "$amount" },
                    count: { $sum: 1 },
                },
            },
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