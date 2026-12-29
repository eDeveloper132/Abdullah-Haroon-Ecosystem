"use client";

import React, { useState, useEffect, useCallback, useTransition, useRef } from "react";
import type { SalaryRecord, SalaryPaymentStatus } from "../../types/account";
import {
  getSalariesApi,
  generateMonthlySalariesApi,
  disburseSalaryApi,
} from "../../services/api/accountApi";
import { PaginationControls } from "../common/PaginationControls";
import { MobileTableDrawer } from "../common/MobileTableDrawer";
import { escapeHtml, getKarachiMonthString } from "../../utils/formatters";

interface SalaryManagementTabProps {
  onDataChanged: () => void;
  canGeneratePayroll?: boolean;
}

export const SalaryManagementTab: React.FC<SalaryManagementTabProps> = ({
  onDataChanged,
  canGeneratePayroll = true,
}) => {
  const [, startTransition] = useTransition();

  const getCurrentMonth = () => getKarachiMonthString();
  const disburseLockRef = useRef(false);

  const [month, setMonth] = useState<string>(getCurrentMonth());
  const [status, setStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);

  const [salaries, setSalaries] = useState<SalaryRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // Modal states
  const [selectedSalary, setSelectedSalary] = useState<SalaryRecord | null>(null);
  const [isDisburseModalOpen, setIsDisburseModalOpen] = useState<boolean>(false);
  const [disburseAmount, setDisburseAmount] = useState<number | string>("");
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Bank Transfer" | "Cheque">("Cash");
  const [referenceNo, setReferenceNo] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isSubmittingDisburse, setIsSubmittingDisburse] = useState<boolean>(false);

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

  const loadSalaries = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getSalariesApi({
        month: month !== "all" ? month : undefined,
        status: status !== "all" ? status : undefined,
        q: searchQuery.trim() || undefined,
        page,
        limit,
      });

      if (res.success) {
        setSalaries(res.data || []);
        setTotalPages(res.totalPages || 1);
        setTotalItems(res.total || 0);
      } else {
        setSalaries([]);
      }
    } catch (err) {
      console.error("Error loading salaries:", err);
      setSalaries([]);
    } finally {
      setIsLoading(false);
    }
  }, [month, status, searchQuery, page, limit]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSalaries();
    }, 200);

    return () => clearTimeout(timer);
  }, [loadSalaries]);

  const handleGeneratePayroll = async () => {
    if (!window.confirm(`Generate official salary slips for all active teachers for month ${month}?`)) {
      return;
    }

    setIsGenerating(true);
    try {
      const res = await generateMonthlySalariesApi(month);
      alert(res.message);
      loadSalaries();
      onDataChanged();
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOpenDisburseModal = (salary: SalaryRecord) => {
    setSelectedSalary(salary);
    setDisburseAmount(salary.balance_due > 0 ? salary.balance_due : salary.net_salary);
    setPaymentMethod("Cash");
    setReferenceNo("");
    setNotes("");
    setIsDisburseModalOpen(true);
  };

  const handleSubmitDisburse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSalary || disburseLockRef.current) return;

    const amount = Number(disburseAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Please enter a valid disbursement amount greater than 0.");
      return;
    }
    if (amount > selectedSalary.balance_due) {
      alert(`Disbursement amount cannot exceed remaining balance due (${formatPkr(selectedSalary.balance_due)}).`);
      return;
    }

    disburseLockRef.current = true;
    setIsSubmittingDisburse(true);
    try {
      const res = await disburseSalaryApi(selectedSalary._id, {
        amount_paid: amount,
        payment_method: paymentMethod,
        reference_no: referenceNo.trim(),
        notes: notes.trim(),
      });

      if (res.success) {
        setIsDisburseModalOpen(false);
        loadSalaries();
        onDataChanged();
      } else {
        alert(res.message || "Failed to disburse salary.");
      }
    } finally {
      disburseLockRef.current = false;
      setIsSubmittingDisburse(false);
    }
  };

  const formatPkr = (val: number | undefined) => {
    return `PKR ${(val || 0).toLocaleString("en-PK")}`;
  };

  const getStatusBadge = (st: SalaryPaymentStatus) => {
    switch (st) {
      case "Paid":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "Partial":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "Unpaid":
      default:
        return "bg-red-100 text-red-800 border-red-200";
    }
  };

  const handlePrintSlip = (sal: SalaryRecord) => {
    const printWindow = window.open("", "_blank", "noopener,noreferrer");
    if (!printWindow) return;

    const safeSlipNo = escapeHtml(sal.salary_slip_no);
    const safeMonth = escapeHtml(sal.salary_month);
    const safeName = escapeHtml(sal.teacher_name);
    const safeTeacherId = escapeHtml(sal.teacher_id);
    const safeDesignation = escapeHtml(sal.designation || "Teacher");
    const safeStatus = escapeHtml(sal.payment_status);
    const safeMethod = escapeHtml(sal.payment_method || "Cash");
    const safeDate = escapeHtml(
      sal.payment_date ? new Date(sal.payment_date).toLocaleDateString("en-PK") : "Unpaid"
    );
    const safePaidBy = escapeHtml(sal.paid_by || "Portal Administrator");

    printWindow.document.write(`
      <html>
        <head>
          <title>Salary Slip - ${safeSlipNo}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #1e293b; }
            .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
            .school-name { font-size: 20px; font-weight: bold; text-transform: uppercase; }
            .sub-title { font-size: 12px; color: #64748b; margin-top: 4px; }
            .slip-title { font-size: 16px; font-weight: bold; margin-top: 15px; background: #f1f5f9; padding: 8px 12px; border-radius: 6px; }
            .details { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
            .details th, .details td { padding: 8px 12px; border: 1px solid #cbd5e1; text-align: left; }
            .details th { background: #f8fafc; font-weight: bold; }
            .amount { font-family: monospace; font-size: 15px; font-weight: bold; }
            .footer { margin-top: 40px; display: flex; justify-content: space-between; font-size: 12px; }
            .signature { border-top: 1px solid #94a3b8; width: 180px; text-align: center; padding-top: 5px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="school-name">Lady Nusrat Haroon School Ecosystem</div>
            <div class="sub-title">Official Faculty Salary Disbursal Voucher • Educational Trust</div>
            <div class="slip-title">FACULTY PAYSLIP — ${safeSlipNo} (Month: ${safeMonth})</div>
          </div>
          <table class="details">
            <tr><th>Teacher Name</th><td><strong>${safeName}</strong></td><th>Teacher ID</th><td><strong>${safeTeacherId}</strong></td></tr>
            <tr><th>Designation</th><td>${safeDesignation}</td><th>Salary Month</th><td>${safeMonth}</td></tr>
            <tr><th>Base Salary</th><td class="amount">${escapeHtml(formatPkr(sal.base_salary))}</td><th>Allowances</th><td class="amount">${escapeHtml(formatPkr(sal.allowances))}</td></tr>
            <tr><th>Deductions</th><td class="amount">${escapeHtml(formatPkr(sal.deductions))}</td><th>Net Payable</th><td class="amount" style="color: #047857;">${escapeHtml(formatPkr(sal.net_salary))}</td></tr>
            <tr><th>Amount Disbursed</th><td class="amount" style="font-weight: bold;">${escapeHtml(formatPkr(sal.amount_paid))}</td><th>Remaining Balance Due</th><td class="amount" style="color: #b91c1c;">${escapeHtml(formatPkr(sal.balance_due))}</td></tr>
            <tr><th>Payment Status</th><td><strong>${safeStatus}</strong></td><th>Payment Method</th><td>${safeMethod}</td></tr>
            <tr><th>Disbursal Date</th><td>${safeDate}</td><th>Authorized By</th><td>${safePaidBy}</td></tr>
          </table>
          <div class="footer">
            <div class="signature">Faculty Receiver's Signature</div>
            <div class="signature">Accountant / Principal Signature</div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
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
              placeholder="Search by Slip #, Teacher Name, ID..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Action: Generate Monthly Payroll */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Month:</span>
              <input
                type="month"
                value={month}
                onChange={(e) => {
                  setMonth(e.target.value);
                  setPage(1);
                }}
                className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer"
              />
            </div>

            {canGeneratePayroll && (
              <button
                onClick={handleGeneratePayroll}
                disabled={isGenerating}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isGenerating ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                )}
                <span>Generate Payroll</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2 pt-1 overflow-x-auto text-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase mr-1">Status:</span>
          {["all", "Unpaid", "Partial", "Paid"].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatus(st);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-xl font-bold text-xs cursor-pointer transition-all ${
                status === st
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              {st === "all" ? "All Statuses" : st}
            </button>
          ))}
        </div>
      </div>

      {/* Salary Slips Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center space-y-3">
            <div className="inline-block w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Loading salary records...</p>
          </div>
        ) : salaries.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <h4 className="text-sm font-bold text-slate-800">No Salary Slips Generated for {month}</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Click "Generate Payroll" above to automatically create monthly salary vouchers for all active faculty.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Slip #</th>
                    <th className="py-3 px-3">Teacher</th>
                    <th className="py-3 px-3">Month</th>
                    <th className="py-3 px-3 text-right">Base Salary</th>
                    <th className="py-3 px-3 text-right">Net Payable</th>
                    <th className="py-3 px-3 text-right">Paid</th>
                    <th className="py-3 px-3 text-right">Balance Due</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {salaries.map((sal) => (
                    <tr
                      key={sal._id}
                      onClick={() => setSelectedSalary(sal)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                        {sal.salary_slip_no}
                      </td>

                      <td className="py-3 px-3">
                        <div className="leading-tight">
                          <span className="font-bold text-slate-900">{sal.teacher_name}</span>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            {sal.teacher_id} • {sal.designation}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono font-semibold text-slate-600 whitespace-nowrap">
                        {sal.salary_month}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-medium">
                        {formatPkr(sal.base_salary)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        {formatPkr(sal.net_salary)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">
                        {formatPkr(sal.amount_paid)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-red-700">
                        {formatPkr(sal.balance_due)}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${getStatusBadge(sal.payment_status)}`}>
                          {sal.payment_status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          {sal.payment_status !== "Paid" && (
                            <button
                              onClick={() => handleOpenDisburseModal(sal)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] cursor-pointer active:scale-95 shadow-2xs"
                            >
                              Disburse
                            </button>
                          )}

                          <button
                            onClick={() => handlePrintSlip(sal)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-white active:scale-90 cursor-pointer shadow-2xs"
                            title="Print Salary Slip"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View */}
            <div className="sm:hidden divide-y divide-slate-100">
              {salaries.map((sal) => (
                <div
                  key={sal._id}
                  onClick={() => setSelectedSalary(sal)}
                  className="p-3.5 hover:bg-slate-50 cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-slate-800">
                      {sal.salary_slip_no}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${getStatusBadge(sal.payment_status)}`}>
                      {sal.payment_status}
                    </span>
                  </div>

                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-xs text-slate-900">{sal.teacher_name}</h4>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Month: {sal.salary_month}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-slate-900">
                        Net: {formatPkr(sal.net_salary)}
                      </div>
                      {sal.balance_due > 0 && (
                        <div className="text-[10px] font-mono text-red-600 font-bold">
                          Due: {formatPkr(sal.balance_due)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
                    {sal.payment_status !== "Paid" ? (
                      <button
                        onClick={() => handleOpenDisburseModal(sal)}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px]"
                      >
                        Disburse Salary
                      </button>
                    ) : (
                      <span className="text-emerald-700 font-bold text-[10px]">Fully Cleared</span>
                    )}

                    <button
                      onClick={() => handlePrintSlip(sal)}
                      className="text-[10px] font-bold text-indigo-700 p-1 flex items-center gap-1"
                    >
                      Print Slip ›
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            <PaginationControls
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsLabel="salary vouchers"
              onPageChange={(newPage) => {
                startTransition(() => {
                  setPage(newPage);
                });
              }}
            />
          </>
        )}
      </div>

      {/* Disburse Salary Modal */}
      {isDisburseModalOpen && selectedSalary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="fixed inset-0" onClick={() => setIsDisburseModalOpen(false)} aria-hidden="true" />

          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white">Disburse Faculty Salary</h3>
                <p className="text-[11px] text-slate-400">
                  {selectedSalary.teacher_name} • Slip #{selectedSalary.salary_slip_no}
                </p>
              </div>
              <button
                onClick={() => setIsDisburseModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitDisburse} className="p-5 space-y-3.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Net Salary Payable</span>
                  <span className="text-base font-black text-slate-900 font-mono">
                    {formatPkr(selectedSalary.net_salary)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Current Due</span>
                  <span className="text-base font-black text-red-700 font-mono">
                    {formatPkr(selectedSalary.balance_due)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Payment Amount (PKR) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={disburseAmount}
                  onChange={(e) => setDisburseAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-emerald-800 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold cursor-pointer"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                    Reference / Cheque #
                  </label>
                  <input
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="Optional ref..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Disbursal remarks..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsDisburseModalOpen(false)}
                  className="px-4 py-2 border rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDisburse}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  {isSubmittingDisburse ? "Recording..." : "Confirm & Disburse"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Drawer for Mobile Row Inspection */}
      <MobileTableDrawer
        isOpen={Boolean(selectedSalary && !isDisburseModalOpen)}
        onClose={() => setSelectedSalary(null)}
        title={selectedSalary ? selectedSalary.teacher_name : "Salary Voucher"}
        subtitle={selectedSalary ? `Slip #${selectedSalary.salary_slip_no} • ${selectedSalary.salary_month}` : undefined}
      >
        {selectedSalary && (
          <div className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Base Salary</span>
                <span className="font-mono font-bold">{formatPkr(selectedSalary.base_salary)}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Net Salary</span>
                <span className="font-mono font-bold text-emerald-800">{formatPkr(selectedSalary.net_salary)}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Amount Disbursed</span>
                <span className="font-mono font-bold text-emerald-700">{formatPkr(selectedSalary.amount_paid)}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Balance Due</span>
                <span className="font-mono font-bold text-red-700">{formatPkr(selectedSalary.balance_due)}</span>
              </div>
            </div>

            <div className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-500 font-bold">Status:</span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadge(selectedSalary.payment_status)}`}>
                {selectedSalary.payment_status}
              </span>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              {selectedSalary.payment_status !== "Paid" && (
                <button
                  onClick={() => handleOpenDisburseModal(selectedSalary)}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                >
                  Disburse Salary Payment
                </button>
              )}
              <button
                onClick={() => handlePrintSlip(selectedSalary)}
                className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                Print Official Pay Slip
              </button>
            </div>
          </div>
        )}
      </MobileTableDrawer>
    </div>
  );
};
