import { generateMonthlySalaries, fetchSalaries, disburseSalary, createExpense, fetchExpenses, payExpenseDue, deleteExpense, computeAccountsOverview, } from "../services/account.service.js";
export const generateSalariesHandler = async (req, res) => {
    try {
        const { month } = req.body || {};
        const result = await generateMonthlySalaries(typeof month === "string" ? month : "", req.operator?.name || "Portal Administrator", req.operator?.id || "SYSTEM-PORTAL");
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error generating monthly salaries:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to generate salaries.",
        });
    }
};
export const getSalariesHandler = async (req, res) => {
    try {
        const { month, status, teacher_id, q, page, limit } = req.query;
        const result = await fetchSalaries({
            month: month ? String(month) : undefined,
            status: status ? String(status) : undefined,
            teacher_id: teacher_id ? String(teacher_id) : undefined,
            q: q ? String(q) : undefined,
            page: page ? Number(page) : 1,
            limit: limit ? Number(limit) : 10,
        });
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error fetching salaries:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch salaries.",
        });
    }
};
export const disburseSalaryHandler = async (req, res) => {
    try {
        const id = String(req.params.id || "");
        const { amount_paid, payment_method, reference_no, notes } = req.body || {};
        const result = await disburseSalary(id, {
            amount_paid,
            payment_method,
            reference_no,
            notes,
            operator: req.operator?.name || "Portal Administrator",
            operatorId: req.operator?.id || "SYSTEM-PORTAL",
        });
        if (!result.success) {
            return res.status(result.statusCode || 400).json(result);
        }
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error disbursing salary:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to disburse salary.",
        });
    }
};
export const createExpenseHandler = async (req, res) => {
    try {
        const result = await createExpense(req.body || {}, req.operator?.name || "Portal Administrator", req.operator?.id || "SYSTEM-PORTAL");
        if (!result.success) {
            return res.status(result.statusCode || 400).json(result);
        }
        return res.status(201).json(result);
    }
    catch (error) {
        console.error("Error creating expense:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create expense.",
        });
    }
};
export const getExpensesHandler = async (req, res) => {
    try {
        const { category, status, expense_type, q, from_date, to_date, page, limit } = req.query;
        const result = await fetchExpenses({
            category: category ? String(category) : undefined,
            status: status ? String(status) : undefined,
            expense_type: expense_type ? String(expense_type) : undefined,
            q: q ? String(q) : undefined,
            from_date: from_date ? String(from_date) : undefined,
            to_date: to_date ? String(to_date) : undefined,
            page: page ? Number(page) : 1,
            limit: limit ? Number(limit) : 10,
        });
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error fetching expenses:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch expenses.",
        });
    }
};
export const payExpenseDueHandler = async (req, res) => {
    try {
        const id = String(req.params.id || "");
        const { amount_paid, payment_method, notes } = req.body || {};
        const result = await payExpenseDue(id, { amount_paid, payment_method, notes }, req.operator?.name || "Portal Administrator", req.operator?.id || "SYSTEM-PORTAL");
        if (!result.success) {
            return res.status(result.statusCode || 400).json(result);
        }
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error paying expense due:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to pay expense due.",
        });
    }
};
export const deleteExpenseHandler = async (req, res) => {
    try {
        const id = String(req.params.id || "");
        const result = await deleteExpense(id, req.operator?.name || "Portal Administrator", req.operator?.id || "SYSTEM-PORTAL");
        if (!result.success) {
            return res.status(result.statusCode || 404).json(result);
        }
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error deleting expense:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete expense.",
        });
    }
};
export const getAccountsOverviewHandler = async (req, res) => {
    try {
        const overview = await computeAccountsOverview();
        // Separation of Duties: Cashier sees operational payroll/expense dues only,
        // without executive school-wide net treasury surplus/profit totals.
        if (req.operator?.role === "cashier") {
            return res.status(200).json({
                success: true,
                overview: {
                    ...overview,
                    restricted: true,
                    incomes: {
                        totalIncome: 0,
                        totalVouchersCollected: 0,
                        restricted: true,
                    },
                    netOperatingBalance: null,
                },
            });
        }
        return res.status(200).json({ success: true, overview });
    }
    catch (error) {
        console.error("Error computing accounts overview:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load accounts overview.",
        });
    }
};
//# sourceMappingURL=account.controller.js.map