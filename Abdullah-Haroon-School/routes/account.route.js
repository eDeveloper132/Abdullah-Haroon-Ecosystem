import express from "express";
import { generateSalariesHandler, getSalariesHandler, disburseSalaryHandler, createExpenseHandler, getExpensesHandler, payExpenseDueHandler, deleteExpenseHandler, getAccountsOverviewHandler, } from "../controllers/account.controller.js";
const router = express.Router();
// Accounts overview & ledger
router.get("/overview", getAccountsOverviewHandler);
// Salaries & Payroll
router.post("/salaries/generate", generateSalariesHandler);
router.get("/salaries", getSalariesHandler);
router.post("/salaries/:id/disburse", disburseSalaryHandler);
// Expenses & Operational Dues
router.post("/expenses", createExpenseHandler);
router.get("/expenses", getExpensesHandler);
router.post("/expenses/:id/pay", payExpenseDueHandler);
router.delete("/expenses/:id", deleteExpenseHandler);
export default router;
//# sourceMappingURL=account.route.js.map