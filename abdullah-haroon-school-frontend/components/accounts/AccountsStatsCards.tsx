"use client";

import React from "react";
import type { AccountsOverviewData } from "../../types/account";

interface AccountsStatsCardsProps {
  overview: AccountsOverviewData | null;
  onRefresh: () => void;
  activeTab: "overview" | "salaries" | "expenses" | "statement";
  onTabChange: (tab: "overview" | "salaries" | "expenses" | "statement") => void;
  isExecutive?: boolean;
}

export const AccountsStatsCards: React.FC<AccountsStatsCardsProps> = ({
  overview,
  onRefresh,
  activeTab,
  onTabChange,
  isExecutive = true,
}) => {
  const formatPkr = (val: number | undefined) => {
    return `PKR ${(val || 0).toLocaleString("en-PK")}`;
  };

  const isPositiveBalance = (overview?.netOperatingBalance || 0) >= 0;

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-indigo-700/60 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-32 -mb-16 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold tracking-wide uppercase">
                Financial Accounts & General Ledger
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-semibold tracking-wide">
                Audited & Reconciled
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white">
              School Accounts, Payroll & Operational Dues
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Unified treasury desk managing student fee collections, faculty salary disbursals,
              utility bills, operational expenses, and outstanding vendor liabilities.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onRefresh}
              className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-white font-bold text-xs border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Refresh Ledger</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="relative z-10 flex items-center gap-1.5 pt-4 mt-4 border-t border-white/10 overflow-x-auto">
          <button
            onClick={() => onTabChange("overview")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "overview"
                ? "bg-white text-slate-900 shadow-md"
                : "text-slate-300 hover:text-white hover:bg-white/10"
            }`}
          >
            Ledger Overview
          </button>

          <button
            onClick={() => onTabChange("salaries")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "salaries"
                ? "bg-white text-slate-900 shadow-md"
                : "text-slate-300 hover:text-white hover:bg-white/10"
            }`}
          >
            Teacher Salaries & Payroll
          </button>

          <button
            onClick={() => onTabChange("expenses")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "expenses"
                ? "bg-white text-slate-900 shadow-md"
                : "text-slate-300 hover:text-white hover:bg-white/10"
            }`}
          >
            Expenses & Dues Management
          </button>

          {isExecutive && (
            <button
              onClick={() => onTabChange("statement")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "statement"
                  ? "bg-white text-slate-900 shadow-md"
                  : "text-slate-300 hover:text-white hover:bg-white/10"
              }`}
            >
              Cash Flow & Statements
            </button>
          )}
        </div>
      </div>

      {/* Primary Accounts Metrics (Executive vs Operational Cashier View) */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isExecutive ? "lg:grid-cols-5" : "lg:grid-cols-3"} gap-3 sm:gap-3.5`}>
        {/* Card 1: Total Fee Incomes (Admin Executive Only) */}
        {isExecutive && (
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Total Incomes (Fees)
              </span>
              <div className="p-1 rounded-lg border text-xs text-emerald-700 bg-emerald-50 border-emerald-200">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-2 truncate font-mono">
              {formatPkr(overview?.incomes.totalIncome)}
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">Student fees collected</span>
          </div>
        )}

        {/* Card 2: Salaries Disbursed */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Salaries Disbursed
            </span>
            <div className="p-1 rounded-lg border text-xs text-indigo-700 bg-indigo-50 border-indigo-200">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-indigo-700 mt-2 truncate font-mono">
            {formatPkr(overview?.expenses.salariesPaid)}
          </div>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Faculty payroll cleared</span>
        </div>

        {/* Card 3: General Expenses Paid */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              General Expenses Paid
            </span>
            <div className="p-1 rounded-lg border text-xs text-blue-700 bg-blue-50 border-blue-200">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
              </svg>
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-blue-700 mt-2 truncate font-mono">
            {formatPkr(overview?.expenses.generalExpensesPaid)}
          </div>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Utilities & maintenance</span>
        </div>

        {/* Card 4: Outstanding Dues */}
        <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-2xs bg-amber-50/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
              Outstanding Dues
            </span>
            <div className="p-1 rounded-lg border text-xs text-amber-700 bg-amber-100 border-amber-300">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-900 mt-2 truncate font-mono">
            {formatPkr(overview?.dues.totalOutstandingDues)}
          </div>
          <span className="text-[10px] text-amber-700 mt-0.5 block">Unpaid salaries & vendor bills</span>
        </div>

        {/* Card 5: Net Operating Balance (Admin Executive Only) */}
        {isExecutive && (
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Net Treasury Balance
              </span>
              <div className={`p-1 rounded-lg border text-xs ${isPositiveBalance ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-red-700 bg-red-50 border-red-200"}`}>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                </svg>
              </div>
            </div>
            <div className={`text-xl sm:text-2xl font-black mt-2 truncate font-mono ${isPositiveBalance ? "text-emerald-800" : "text-red-700"}`}>
              {formatPkr(overview?.netOperatingBalance)}
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">Collections minus total disbursals</span>
          </div>
        )}
      </div>
    </div>
  );
};
