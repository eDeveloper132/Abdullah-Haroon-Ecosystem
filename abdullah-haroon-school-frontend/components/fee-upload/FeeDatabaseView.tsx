"use client";

import React from "react";
import type { FeeStructureRecord, FeeStatsData } from "../../types/fee";
import { formatCurrency } from "../../utils/formatters";

interface FeeDatabaseViewProps {
  feeList: FeeStructureRecord[];
  loading: boolean;
  search: string;
  stats: FeeStatsData | null;
  onSearchChange: (q: string) => void;
  onRefresh: () => void;
}

export const FeeDatabaseView: React.FC<FeeDatabaseViewProps> = ({
  feeList,
  loading,
  search,
  stats,
  onSearchChange,
  onRefresh,
}) => {
  const filteredList = feeList.filter((f) => {
    if (!search) return true;
    return f.class_name.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Header & Refresh */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Configured Fee Structures (MongoDB)</h2>
          <p className="text-sm text-slate-600 mt-1">
            Official class fee rates saved in the school management database.
          </p>
        </div>

        <button
          onClick={onRefresh}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-all self-start md:self-auto cursor-pointer"
        >
          <svg className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh Fee Database
        </button>
      </div>

      {/* Revenue & Overview Stats */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-xs font-medium text-slate-500">Total Configured Classes</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.totalClasses}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-xs font-medium text-emerald-600">Total Monthly Fee (Per Student Base)</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {formatCurrency(stats.totalMonthlyProjected)}
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-xs font-medium text-indigo-600">Average Class Tuition Fee</div>
            <div className="text-2xl font-bold text-indigo-700 mt-1">
              {formatCurrency(stats.avgMonthlyFee)}
            </div>
          </div>
        </div>
      )}

      {/* Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <input
              type="text"
              placeholder="Filter by class name..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
            <svg className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <div className="text-xs text-slate-500">
            Total Classes: <span className="font-bold text-slate-800">{filteredList.length}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Class Name</th>
                <th className="py-3 px-4">Monthly Tuition</th>
                <th className="py-3 px-4">Admission Fee</th>
                <th className="py-3 px-4">Due Day</th>
                <th className="py-3 px-4">Late Fine</th>
                <th className="py-3 px-4">Default Category</th>
                <th className="py-3 px-4">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                      Loading fee structures...
                    </div>
                  </td>
                </tr>
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No fee structures found.
                  </td>
                </tr>
              ) : (
                filteredList.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{f.class_name}</td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                      {formatCurrency(f.monthly_tuition_fee)}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-800">
                      {formatCurrency(f.admission_fee)}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-medium text-[11px]">
                        {f.due_day_of_month}th of month
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-amber-700">
                      {formatCurrency(f.late_fee_amount)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="capitalize px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700">
                        {f.student_type || "regular"}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                      {f.updatedAt ? new Date(f.updatedAt).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
