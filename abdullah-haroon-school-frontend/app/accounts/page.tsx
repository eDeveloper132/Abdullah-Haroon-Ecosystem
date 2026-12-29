"use client";

import React, { useState, useEffect, useCallback } from "react";
import type { AccountsOverviewData } from "../../types/account";
import { getAccountsOverviewApi } from "../../services/api/accountApi";
import { AccountsStatsCards } from "../../components/accounts/AccountsStatsCards";
import { SalaryManagementTab } from "../../components/accounts/SalaryManagementTab";
import { ExpensesManagementTab } from "../../components/accounts/ExpensesManagementTab";
import { FinancialLedgerTab } from "../../components/accounts/FinancialLedgerTab";
import { useAuth } from "../../components/common/AuthProvider";
import { canManageExecutiveAccounts } from "../../utils/rbac";

export default function AccountsPortalPage() {
  const { user } = useAuth();
  const isExecutive = canManageExecutiveAccounts(user?.role);
  const [overview, setOverview] = useState<AccountsOverviewData | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "salaries" | "expenses" | "statement">("overview");

  useEffect(() => {
    if (!isExecutive && activeTab === "statement") {
      setActiveTab("overview");
    }
  }, [isExecutive, activeTab]);

  const loadOverview = useCallback(async () => {
    const res = await getAccountsOverviewApi();
    if (res.success && res.overview) {
      setOverview(res.overview);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Accounts Executive Stats Banner & Navigation Tabs */}
        <AccountsStatsCards
          overview={overview}
          onRefresh={loadOverview}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          isExecutive={isExecutive}
        />

        {/* Tab 1: Ledger Overview & Quick Gateway */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Gateway Cards to Salaries, Expenses, and (Admin-only) Statements */}
            <div className={`grid grid-cols-1 ${isExecutive ? "md:grid-cols-3" : "md:grid-cols-2"} gap-4`}>
              <div
                onClick={() => setActiveTab("salaries")}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer group hover:border-indigo-400"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 group-hover:scale-105 transition-transform">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-slate-900 group-hover:text-indigo-700">
                      Teacher Salaries & Payroll
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {isExecutive
                        ? "Generate monthly payroll slips & disburse"
                        : "Disburse admin-approved monthly payroll slips"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Pending Salary Dues:</span>
                  <span className="font-mono font-bold text-red-700">
                    PKR {(overview?.dues.pendingSalariesDue || 0).toLocaleString("en-PK")}
                  </span>
                </div>
              </div>

              <div
                onClick={() => setActiveTab("expenses")}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer group hover:border-blue-400"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 group-hover:scale-105 transition-transform">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-slate-900 group-hover:text-blue-700">
                      Expenses & Operational Dues
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Utility bills, stationery, maintenance
                    </p>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Pending Vendor Bills:</span>
                  <span className="font-mono font-bold text-red-700">
                    PKR {(overview?.dues.pendingExpensesDue || 0).toLocaleString("en-PK")}
                  </span>
                </div>
              </div>

              {isExecutive && (
                <div
                  onClick={() => setActiveTab("statement")}
                  className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer group hover:border-emerald-400"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 group-hover:scale-105 transition-transform">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-slate-900 group-hover:text-emerald-700">
                        Financial Cash Flow Statement
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Net operating surplus & category distribution
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Net Treasury Balance:</span>
                    <span className="font-mono font-bold text-emerald-800">
                      PKR {(overview?.netOperatingBalance || 0).toLocaleString("en-PK")}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Embedded Financial Statement Preview (Admin Only) */}
            {isExecutive && <FinancialLedgerTab overview={overview} />}
          </div>
        )}

        {/* Tab 2: Salaries & Payroll */}
        {activeTab === "salaries" && (
          <SalaryManagementTab
            onDataChanged={loadOverview}
            canGeneratePayroll={isExecutive}
          />
        )}

        {/* Tab 3: Expenses & Dues */}
        {activeTab === "expenses" && (
          <ExpensesManagementTab
            onDataChanged={loadOverview}
            canDeleteExpense={isExecutive}
          />
        )}

        {/* Tab 4: Cash Flow & Statements (Admin Only) */}
        {activeTab === "statement" && isExecutive && (
          <FinancialLedgerTab overview={overview} />
        )}
      </div>
    </div>
  );
}
