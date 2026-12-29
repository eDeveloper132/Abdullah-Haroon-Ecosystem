"use client";

import React, { useState, useEffect, useCallback, useTransition } from "react";
import type { ExpenseRecord, ExpenseCategory, ExpenseStatus, ExpenseType } from "../../types/account";
import {
  getExpensesApi,
  createExpenseApi,
  payExpenseDueApi,
  deleteExpenseApi,
} from "../../services/api/accountApi";
import { PaginationControls } from "../common/PaginationControls";
import { MobileTableDrawer } from "../common/MobileTableDrawer";

interface ExpensesManagementTabProps {
  onDataChanged: () => void;
  canDeleteExpense?: boolean;
}

export const ExpensesManagementTab: React.FC<ExpensesManagementTabProps> = ({
  onDataChanged,
  canDeleteExpense = true,
}) => {
  const [, startTransition] = useTransition();

  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);

  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(null);
  const [isPayDueModalOpen, setIsPayDueModalOpen] = useState<boolean>(false);
  const [payDueAmount, setPayDueAmount] = useState<number | string>("");
  const [payDueMethod, setPayDueMethod] = useState<"Cash" | "Bank Transfer" | "Cheque">("Cash");
  const [payDueNotes, setPayDueNotes] = useState<string>("");
  const [isSubmittingPay, setIsSubmittingPay] = useState<boolean>(false);

  // Add Expense form state
  const [title, setTitle] = useState("");
  const [expCategory, setExpCategory] = useState<ExpenseCategory>("Utility_Bills");
  const [expenseType, setExpenseType] = useState<ExpenseType>("Operational_Expense");
  const [amount, setAmount] = useState<number | string>("");
  const [expStatus, setExpStatus] = useState<ExpenseStatus>("Paid");
  const [paidAmount, setPaidAmount] = useState<number | string>("");
  const [dueDate, setDueDate] = useState("");
  const [paidTo, setPaidTo] = useState("");
  const [receiptInvoiceNo, setReceiptInvoiceNo] = useState("");
  const [expPaymentMethod, setExpPaymentMethod] = useState<"Cash" | "Bank Transfer" | "Cheque">("Cash");
  const [notes, setNotes] = useState("");
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);

  // Responsive page limit (Max 10 on PC, 5 on Mobile)
  useEffect(() => {
    const updateLimit = () => {
      const isMobile = window.innerWidth < 640;
      setLimit(isMobile ? 5 : 10);
    };

    updateLimit();
    window.addEventListener("resize", updateLimit);
    return () => window.removeEventListener("resize", updateLimit);
  }, []);

  const loadExpenses = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getExpensesApi({
        category: category !== "all" ? category : undefined,
        status: status !== "all" ? status : undefined,
        q: searchQuery.trim() || undefined,
        page,
        limit,
      });

      if (res.success) {
        setExpenses(res.data || []);
        setTotalPages(res.totalPages || 1);
        setTotalItems(res.total || 0);
      } else {
        setExpenses([]);
      }
    } catch (err) {
      console.error("Error loading expenses:", err);
      setExpenses([]);
    } finally {
      setIsLoading(false);
    }
  }, [category, status, searchQuery, page, limit]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadExpenses();
    }, 200);

    return () => clearTimeout(timer);
  }, [loadExpenses]);

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingAdd) return;
    const totalAmt = Number(amount);
    if (!title.trim() || !Number.isFinite(totalAmt) || totalAmt <= 0) {
      alert("Please provide a valid title and amount greater than 0.");
      return;
    }

    let finalPaid = 0;
    if (expStatus === "Paid") {
      finalPaid = totalAmt;
    } else if (expStatus === "Pending") {
      finalPaid = 0;
    } else if (expStatus === "Partial") {
      const partialAmt = Number(paidAmount);
      if (!Number.isFinite(partialAmt) || partialAmt <= 0 || partialAmt >= totalAmt) {
        alert("For Partial payment status, paid amount must be greater than 0 and less than total amount.");
        return;
      }
      finalPaid = partialAmt;
    }

    setIsSubmittingAdd(true);
    try {
      const res = await createExpenseApi({
        title: title.trim(),
        category: expCategory,
        expense_type: expenseType,
        amount: totalAmt,
        status: expStatus,
        paid_amount: finalPaid,
        due_date: dueDate || null,
        payment_method: expPaymentMethod,
        paid_to: paidTo.trim(),
        receipt_invoice_no: receiptInvoiceNo.trim(),
        notes: notes.trim(),
      });

      if (res.success) {
        setIsAddModalOpen(false);
        // Reset form
        setTitle("");
        setAmount("");
        setPaidAmount("");
        setDueDate("");
        setPaidTo("");
        setReceiptInvoiceNo("");
        setNotes("");
        loadExpenses();
        onDataChanged();
      } else {
        alert(res.message || "Failed to create expense.");
      }
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  const handleOpenPayDueModal = (expense: ExpenseRecord) => {
    setSelectedExpense(expense);
    setPayDueAmount(expense.balance_due);
    setPayDueMethod("Cash");
    setPayDueNotes("");
    setIsPayDueModalOpen(true);
  };

  const handleSubmitPayDue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExpense || isSubmittingPay) return;

    const amt = Number(payDueAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      alert("Please enter a valid payment amount greater than 0.");
      return;
    }
    if (amt > selectedExpense.balance_due) {
      alert(`Payment amount cannot exceed remaining balance due (PKR ${selectedExpense.balance_due.toLocaleString("en-PK")}).`);
      return;
    }

    setIsSubmittingPay(true);
    try {
      const res = await payExpenseDueApi(selectedExpense._id, {
        amount_paid: amt,
        payment_method: payDueMethod,
        notes: payDueNotes.trim(),
      });

      if (res.success) {
        setIsPayDueModalOpen(false);
        loadExpenses();
        onDataChanged();
      } else {
        alert(res.message || "Failed to clear expense due.");
      }
    } finally {
      setIsSubmittingPay(false);
    }
  };

  const handleDeleteExpense = async (id: string, name: string) => {
    if (!window.confirm(`Permanently delete expense voucher "${name}"?`)) return;

    const res = await deleteExpenseApi(id);
    if (res.success) {
      loadExpenses();
      onDataChanged();
    } else {
      alert(res.message || "Failed to delete expense.");
    }
  };

  const formatPkr = (val: number | undefined) => {
    return `PKR ${(val || 0).toLocaleString("en-PK")}`;
  };

  const getStatusBadge = (st: ExpenseStatus) => {
    switch (st) {
      case "Paid":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "Partial":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "Pending":
      default:
        return "bg-red-100 text-red-800 border-red-200";
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search expenses by Title, Voucher #, Payee..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer self-end sm:self-auto"
          >
            <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            <span>Record Expense / Due</span>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold cursor-pointer"
            >
              <option value="all">All Categories</option>
              <option value="Utility_Bills">Utility Bills (Electricity, Water, Gas)</option>
              <option value="Maintenance">Maintenance & Repairs</option>
              <option value="Supplies">School & Office Supplies</option>
              <option value="Printing_Stationery">Printing & Stationery</option>
              <option value="Refreshments">Refreshments</option>
              <option value="Government_Dues">Board & Government Dues</option>
              <option value="Other">Other Expenses</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
              Payment Status
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="Paid">Fully Paid</option>
              <option value="Pending">Pending / Unpaid Due</option>
              <option value="Partial">Partially Paid</option>
            </select>
          </div>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center space-y-3">
            <div className="inline-block w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Loading expenses & dues...</p>
          </div>
        ) : expenses.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <h4 className="text-sm font-bold text-slate-800">No Expenses Recorded</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Click "Record Expense / Due" above to log utility bills, repair expenses, or vendor dues.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Voucher #</th>
                    <th className="py-3 px-3">Title & Category</th>
                    <th className="py-3 px-3">Payee / Vendor</th>
                    <th className="py-3 px-3 text-right">Total Amount</th>
                    <th className="py-3 px-3 text-right">Paid</th>
                    <th className="py-3 px-3 text-right">Balance Due</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {expenses.map((exp) => (
                    <tr
                      key={exp._id}
                      onClick={() => setSelectedExpense(exp)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                        {exp.voucher_no}
                      </td>

                      <td className="py-3 px-3">
                        <div className="leading-tight">
                          <span className="font-bold text-slate-900">{exp.title}</span>
                          <span className="text-[10px] text-slate-400 block font-medium">
                            {exp.category.replace("_", " ")}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-slate-600 font-medium">
                        {exp.paid_to || "-"}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-black text-slate-900">
                        {formatPkr(exp.amount)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">
                        {formatPkr(exp.paid_amount)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-red-700">
                        {formatPkr(exp.balance_due)}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${getStatusBadge(exp.status)}`}>
                          {exp.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          {exp.balance_due > 0 && (
                            <button
                              onClick={() => handleOpenPayDueModal(exp)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] cursor-pointer active:scale-95"
                            >
                              Pay Due
                            </button>
                          )}

                          {canDeleteExpense && (
                            <button
                              onClick={() => handleDeleteExpense(exp._id, exp.title)}
                              className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 active:scale-90 cursor-pointer"
                              title="Delete Expense"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View */}
            <div className="sm:hidden divide-y divide-slate-100">
              {expenses.map((exp) => (
                <div
                  key={exp._id}
                  onClick={() => setSelectedExpense(exp)}
                  className="p-3.5 hover:bg-slate-50 cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-slate-800">
                      {exp.voucher_no}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${getStatusBadge(exp.status)}`}>
                      {exp.status}
                    </span>
                  </div>

                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-xs text-slate-900">{exp.title}</h4>
                      <span className="text-[10px] text-slate-400">
                        {exp.category.replace("_", " ")} {exp.paid_to ? `• ${exp.paid_to}` : ""}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-slate-900">
                        {formatPkr(exp.amount)}
                      </div>
                      {exp.balance_due > 0 && (
                        <div className="text-[10px] font-mono text-red-600 font-bold">
                          Due: {formatPkr(exp.balance_due)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
                    {exp.balance_due > 0 ? (
                      <button
                        onClick={() => handleOpenPayDueModal(exp)}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px]"
                      >
                        Pay Due
                      </button>
                    ) : (
                      <span className="text-emerald-700 font-bold text-[10px]">Settled</span>
                    )}

                    <span className="text-indigo-700 font-bold text-[10px]">
                      Tap for details ›
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            <PaginationControls
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsLabel="expense vouchers"
              onPageChange={(newPage) => {
                startTransition(() => {
                  setPage(newPage);
                });
              }}
            />
          </>
        )}
      </div>

      {/* Record Expense Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="fixed inset-0" onClick={() => setIsAddModalOpen(false)} aria-hidden="true" />

          <div className="relative z-10 w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white">Record School Expense or Due</h3>
                <p className="text-[11px] text-slate-400">
                  Utilities, repairs, maintenance, supplies, vendor liabilities
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="p-5 space-y-3.5 text-xs overflow-y-auto">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Title / Description <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. K-Electric Bill, Campus Plumbing Repairs..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Category
                  </label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold cursor-pointer"
                  >
                    <option value="Utility_Bills">Utility Bills</option>
                    <option value="Maintenance">Maintenance & Repairs</option>
                    <option value="Supplies">School Supplies</option>
                    <option value="Printing_Stationery">Printing & Stationery</option>
                    <option value="Refreshments">Refreshments</option>
                    <option value="Government_Dues">Board & Govt Dues</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Expense Type
                  </label>
                  <select
                    value={expenseType}
                    onChange={(e) => setExpenseType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold cursor-pointer"
                  >
                    <option value="Operational_Expense">Operational Expense</option>
                    <option value="Payable_Due">Payable Due (Vendor)</option>
                    <option value="Capital_Expense">Capital Asset Expense</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Total Amount (PKR) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="15000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Initial Payment Status
                  </label>
                  <select
                    value={expStatus}
                    onChange={(e) => setExpStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold cursor-pointer"
                  >
                    <option value="Paid">Fully Paid (Cleared Now)</option>
                    <option value="Pending">Pending Due (Unpaid)</option>
                    <option value="Partial">Partially Paid</option>
                  </select>
                </div>
              </div>

              {expStatus === "Partial" && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Amount Paid Today (PKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    placeholder="5000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-emerald-800"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Vendor / Payee Name
                  </label>
                  <input
                    type="text"
                    value={paidTo}
                    onChange={(e) => setPaidTo(e.target.value)}
                    placeholder="e.g. K-Electric, Master Stationary..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Invoice / Receipt #
                  </label>
                  <input
                    type="text"
                    value={receiptInvoiceNo}
                    onChange={(e) => setReceiptInvoiceNo(e.target.value)}
                    placeholder="INV-9923"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Payment Method
                  </label>
                  <select
                    value={expPaymentMethod}
                    onChange={(e) => setExpPaymentMethod(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold cursor-pointer"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Due Date (if payable later)
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional details..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAdd}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  {isSubmittingAdd ? "Saving..." : "Record Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Due Modal */}
      {isPayDueModalOpen && selectedExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="fixed inset-0" onClick={() => setIsPayDueModalOpen(false)} aria-hidden="true" />

          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white">Pay Outstanding Due</h3>
                <p className="text-[11px] text-slate-400">
                  {selectedExpense.title} • Voucher #{selectedExpense.voucher_no}
                </p>
              </div>
              <button
                onClick={() => setIsPayDueModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitPayDue} className="p-5 space-y-3.5 text-xs">
              <div className="p-3 bg-red-50 rounded-xl border border-red-200 flex justify-between items-center">
                <span className="text-red-800 font-bold">Outstanding Balance Due:</span>
                <span className="text-base font-black text-red-900 font-mono">
                  {formatPkr(selectedExpense.balance_due)}
                </span>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Payment Amount (PKR) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={payDueAmount}
                  onChange={(e) => setPayDueAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-emerald-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Payment Method
                </label>
                <select
                  value={payDueMethod}
                  onChange={(e) => setPayDueMethod(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold cursor-pointer"
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={payDueNotes}
                  onChange={(e) => setPayDueNotes(e.target.value)}
                  placeholder="Payment remarks..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPayDueModalOpen(false)}
                  className="px-4 py-2 border rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPay}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  {isSubmittingPay ? "Clearing..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Drawer for Mobile Row Inspection */}
      <MobileTableDrawer
        isOpen={Boolean(selectedExpense && !isPayDueModalOpen)}
        onClose={() => setSelectedExpense(null)}
        title={selectedExpense ? selectedExpense.title : "Expense Record"}
        subtitle={selectedExpense ? `Voucher #${selectedExpense.voucher_no} • ${selectedExpense.category.replace("_", " ")}` : undefined}
      >
        {selectedExpense && (
          <div className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Amount</span>
                <span className="font-mono font-bold text-slate-900">{formatPkr(selectedExpense.amount)}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Paid So Far</span>
                <span className="font-mono font-bold text-emerald-700">{formatPkr(selectedExpense.paid_amount)}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Balance Due</span>
                <span className="font-mono font-bold text-red-700">{formatPkr(selectedExpense.balance_due)}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Payee</span>
                <span className="font-bold text-slate-800">{selectedExpense.paid_to || "-"}</span>
              </div>
            </div>

            {selectedExpense.due_date && (
              <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs font-semibold">
                Due Date: {new Date(selectedExpense.due_date).toLocaleDateString("en-PK")}
              </div>
            )}

            <div className="pt-2 flex flex-col gap-2">
              {selectedExpense.balance_due > 0 && (
                <button
                  onClick={() => handleOpenPayDueModal(selectedExpense)}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                >
                  Pay Outstanding Due
                </button>
              )}
              {canDeleteExpense && (
                <button
                  onClick={() => {
                    const exp = selectedExpense;
                    setSelectedExpense(null);
                    handleDeleteExpense(exp._id, exp.title);
                  }}
                  className="w-full py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 font-bold text-xs"
                >
                  Delete Expense Record
                </button>
              )}
            </div>
          </div>
        )}
      </MobileTableDrawer>
    </div>
  );
};
