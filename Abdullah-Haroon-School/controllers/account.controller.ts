import type { Request, Response } from "express";
import {
  generateMonthlySalaries,
  fetchSalaries,
  disburseSalary,
  createExpense,
  fetchExpenses,
  payExpenseDue,
  deleteExpense,
  computeAccountsOverview,
} from "../services/account.service.js";

export const generateSalariesHandler = async (req: Request, res: Response) => {
  try {
    const { month, operator } = req.body;
    const result = await generateMonthlySalaries(month, operator || "Miss Hina");
    return res.status(200).json(result);
  } catch (error: any) {
    console.error("Error generating monthly salaries:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to generate salaries" });
  }
};

export const getSalariesHandler = async (req: Request, res: Response) => {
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
  } catch (error: any) {
    console.error("Error fetching salaries:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to fetch salaries" });
  }
};

export const disburseSalaryHandler = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { amount_paid, payment_method, reference_no, notes, operator } = req.body;
    const result = await disburseSalary(id, {
      amount_paid,
      payment_method,
      reference_no,
      notes,
      operator: operator || "Miss Hina",
    });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.status(200).json(result);
  } catch (error: any) {
    console.error("Error disbursing salary:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to disburse salary" });
  }
};

export const createExpenseHandler = async (req: Request, res: Response) => {
  try {
    const operator = req.body.operator || "Miss Hina";
    const result = await createExpense(req.body, operator);
    return res.status(201).json(result);
  } catch (error: any) {
    console.error("Error creating expense:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to create expense" });
  }
};

export const getExpensesHandler = async (req: Request, res: Response) => {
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
  } catch (error: any) {
    console.error("Error fetching expenses:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to fetch expenses" });
  }
};

export const payExpenseDueHandler = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { amount_paid, payment_method, notes, operator } = req.body;
    const result = await payExpenseDue(id, { amount_paid, payment_method, notes }, operator || "Miss Hina");
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.status(200).json(result);
  } catch (error: any) {
    console.error("Error paying expense due:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to pay expense due" });
  }
};

export const deleteExpenseHandler = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const operator = req.query.operator ? String(req.query.operator) : "Miss Hina";
    const result = await deleteExpense(id, operator);
    if (!result.success) {
      return res.status(404).json(result);
    }
    return res.status(200).json(result);
  } catch (error: any) {
    console.error("Error deleting expense:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to delete expense" });
  }
};

export const getAccountsOverviewHandler = async (_req: Request, res: Response) => {
  try {
    const overview = await computeAccountsOverview();
    return res.status(200).json({ success: true, overview });
  } catch (error: any) {
    console.error("Error computing accounts overview:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to load accounts overview" });
  }
};
