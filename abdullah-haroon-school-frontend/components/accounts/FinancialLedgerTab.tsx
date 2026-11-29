"use client";

import React from "react";
import type { AccountsOverviewData } from "../../types/account";

interface FinancialLedgerTabProps {
  overview: AccountsOverviewData | null;
}

export const FinancialLedgerTab: React.FC<FinancialLedgerTabProps> = ({
  overview,
}) => {
  const formatPkr = (val: number | undefined) => {
    return `PKR ${(val || 0).toLocaleString("en-PK")}`;
  };

  const isSurplus = (overview?.netOperatingBalance || 0) >= 0;

  const handlePrintStatement = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (!overview) return;

    const rows = [
      ["Haji Abdullah Haroon School Ecosystem - Financial Statement"],
      ["Generated Date", new Date().toLocaleDateString("en-PK")],
      [],
      ["SECTION 1: REVENUE & INFLOWS"],
      ["Student Fee Collections", overview.incomes.totalFeeIncome],
      ["Other Incomes", overview.incomes.otherIncome],
      ["TOTAL INFLOWS", overview.incomes.totalIncome],
      [],
      ["SECTION 2: DISBURSED EXPENDITURES"],
      ["Faculty Salaries Cleared", overview.expenses.salariesPaid],
      ["General Operational & Maintenance Expenses", overview.expenses.generalExpensesPaid],
      ["TOTAL DISBURSED OUTFLOWS", overview.expenses.totalDisbursed],
      [],
      ["SECTION 3: NET OPERATING BALANCE"],
      ["Surplus / (Deficit)", overview.netOperatingBalance],
      [],
      ["SECTION 4: OUTSTANDING LIABILITIES & DUES"],
      ["Unpaid Faculty Salaries Due", overview.dues.pendingSalariesDue],
      ["Unpaid Vendor & Operational Bills Due", overview.dues.pendingExpensesDue],
      ["TOTAL OUTSTANDING DUES", overview.dues.totalOutstandingDues],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const today = new Date().toISOString().split("T")[0];
    link.setAttribute("download", `Financial_Statement_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Printable Header */}
      <div className="hidden print:block p-6 mb-6 border-b-2 border-slate-900">
        <h1 className="text-xl font-black text-slate-900 uppercase">
          Haji Abdullah Haroon School Ecosystem
        </h1>
        <p className="text-xs text-slate-600">
          Official School Financial Accounts & Cash Flow Statement
        </p>
        <p className="text-[10px] text-slate-500 mt-1">
          Date: {new Date().toLocaleDateString("en-PK")} • Supervised by Audit Desk
        </p>
      </div>

      {/* Top Action Bar */}
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
            Financial Statement & Cash Flow Statement
          </h3>
          <p className="text-[11px] text-slate-500">
            Reconciled inflows, expenditures, treasury reserves, and pending debts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-bold text-xs text-slate-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>Export Statement</span>
          </button>

          <button
            onClick={handlePrintStatement}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            <span>Print Statement</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Statement Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left: Inflows & Disbursals */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="border-b border-slate-100 pb-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
              1. Operating Revenue (Inflows)
            </h4>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Student Fee Collections</span>
              <strong className="font-mono text-emerald-700">{formatPkr(overview?.incomes.totalFeeIncome)}</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Donations / Dar-ul-Kafala Grants</span>
              <strong className="font-mono text-slate-400">PKR 0</strong>
            </div>
            <div className="flex justify-between py-1 font-bold text-slate-900 bg-emerald-50/50 p-2 rounded-xl">
              <span>Total Treasury Inflows:</span>
              <span className="font-mono text-emerald-800">{formatPkr(overview?.incomes.totalIncome)}</span>
            </div>
          </div>

          <div className="border-b border-slate-100 pb-2 pt-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
              2. Disbursed Expenditures (Outflows)
            </h4>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Faculty Salaries Disbursed</span>
              <strong className="font-mono text-indigo-700">{formatPkr(overview?.expenses.salariesPaid)}</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">General Operational Expenses</span>
              <strong className="font-mono text-blue-700">{formatPkr(overview?.expenses.generalExpensesPaid)}</strong>
            </div>
            <div className="flex justify-between py-1 font-bold text-slate-900 bg-slate-100 p-2 rounded-xl">
              <span>Total Disbursals:</span>
              <span className="font-mono text-slate-900">{formatPkr(overview?.expenses.totalDisbursed)}</span>
            </div>
          </div>
        </div>

        {/* Right: Net Treasury Balance & Liabilities */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="border-b border-slate-100 pb-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
              3. Net Operating Balance
            </h4>
          </div>

          <div className={`p-4 rounded-2xl border text-center ${isSurplus ? "bg-emerald-50 border-emerald-200" : "bg-red-50 border-red-200"}`}>
            <span className="text-[10px] font-bold uppercase tracking-wider block text-slate-600">
              {isSurplus ? "Net Operating Surplus" : "Net Operating Deficit"}
            </span>
            <div className={`text-2xl sm:text-3xl font-black font-mono mt-1 ${isSurplus ? "text-emerald-800" : "text-red-700"}`}>
              {formatPkr(overview?.netOperatingBalance)}
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">
              Inflows minus total cleared disbursals
            </span>
          </div>

          <div className="border-b border-slate-100 pb-2 pt-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
              4. Outstanding Liabilities & Dues
            </h4>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Unpaid Faculty Salaries Due</span>
              <strong className="font-mono text-amber-700">{formatPkr(overview?.dues.pendingSalariesDue)}</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Unpaid Vendor & Operational Bills</span>
              <strong className="font-mono text-amber-700">{formatPkr(overview?.dues.pendingExpensesDue)}</strong>
            </div>
            <div className="flex justify-between py-1 font-bold text-amber-900 bg-amber-50 p-2 rounded-xl border border-amber-200">
              <span>Total Outstanding Debt / Dues:</span>
              <span className="font-mono">{formatPkr(overview?.dues.totalOutstandingDues)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Breakdown Table */}
      {overview?.categoryBreakdown && overview.categoryBreakdown.length > 0 && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
            5. Category-Wise Expense Distribution
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Expense Category</th>
                  <th className="py-2.5 px-3 text-center">Vouchers Count</th>
                  <th className="py-2.5 px-3 text-right">Total Committed Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {overview.categoryBreakdown.map((c, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {c._id ? c._id.replace("_", " ") : "Other"}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono">{c.count}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                      {formatPkr(c.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
