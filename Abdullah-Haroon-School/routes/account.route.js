import express from "express";
import { generateSalariesHandler, getSalariesHandler, disburseSalaryHandler, createExpenseHandler, getExpensesHandler, payExpenseDueHandler, deleteExpenseHandler, getAccountsOverviewHandler, } from "../controllers/account.controller.js";
import { requireRole } from "../middleware/security.middleware.js";
const router = express.Router();
// Accounts overview & ledger (Cashier receives operational-only overview; Admin receives full treasury)
router.get("/overview", getAccountsOverviewHandler);
// Salaries & Payroll (Admin generates slips; Admin & Cashier view and disburse approved slips)
router.post("/salaries/generate", requireRole("admin"), generateSalariesHandler);
router.get("/salaries", getSalariesHandler);
router.post("/salaries/:id/disburse", disburseSalaryHandler);
// Expenses & Operational Dues (Admin & Cashier create/view/pay; Admin ONLY deletes)
router.post("/expenses", createExpenseHandler);
router.get("/expenses", getExpensesHandler);
router.post("/expenses/:id/pay", payExpenseDueHandler);
router.delete("/expenses/:id", requireRole("admin"), deleteExpenseHandler);
export default router;
//# sourceMappingURL=account.route.js.map