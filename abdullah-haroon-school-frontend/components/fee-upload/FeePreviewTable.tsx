"use client";

import React from "react";
import type { ParsedFeeRow } from "../../types/fee";
import { formatCurrency } from "../../utils/formatters";
import { StatusBadge } from "../common/StatusBadge";

interface FeePreviewTableProps {
  rows: ParsedFeeRow[];
  searchFilter: string;
  currentRowIndex: number;
  isUploading: boolean;
  onSearchChange: (val: string) => void;
}

export const FeePreviewTable: React.FC<FeePreviewTableProps> = ({
  rows,
  searchFilter,
  currentRowIndex,
  isUploading,
  onSearchChange,
}) => {
  const filteredRows = rows.filter((r) => {
    if (!searchFilter) return true;
    return r.class_name.toLowerCase().includes(searchFilter.toLowerCase());
  });

  return (
    <div className="space-y-3">
      {/* Search Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 pt-4">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Extracted Fee Structure Preview</h3>
          <p className="text-xs text-slate-500">
            Showing {filteredRows.length} of {rows.length} class records
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Search class name..."
            value={searchFilter}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
          <svg className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto border-t border-slate-100 max-h-[500px]">
        <table className="w-full text-left text-xs text-slate-700">
          <thead className="bg-slate-50/90 text-[11px] font-bold text-slate-500 uppercase tracking-wider sticky top-0 backdrop-blur-xs z-10 border-b border-slate-200/80">
            <tr>
              <th className="py-2.5 px-3">#</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Class Name</th>
              <th className="py-2.5 px-3">Monthly Tuition</th>
              <th className="py-2.5 px-3">Admission Fee</th>
              <th className="py-2.5 px-3">Due Day</th>
              <th className="py-2.5 px-3">Late Fine</th>
              <th className="py-2.5 px-3">Student Type</th>
              <th className="py-2.5 px-3">Exempt?</th>
              <th className="py-2.5 px-3">Log / Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.map((r, index) => {
              const isCurrent = isUploading && rows.indexOf(r) === currentRowIndex;

              return (
                <tr
                  key={r.id}
                  className={`transition-colors ${
                    isCurrent
                      ? "bg-indigo-50/80 font-medium"
                      : r.uploadStatus === "skipped"
                      ? "bg-amber-50/30"
                      : r.uploadStatus === "error"
                      ? "bg-rose-50/30"
                      : "hover:bg-slate-50/50"
                  }`}
                >
                  <td className="py-2 px-3 text-slate-400">{index + 1}</td>
                  <td className="py-2 px-3">
                    <StatusBadge status={r.uploadStatus} theme="indigo" />
                  </td>
                  <td className="py-2 px-3 font-semibold text-slate-900">
                    {r.class_name || <span className="text-rose-500 italic">Missing</span>}
                  </td>
                  <td className="py-2 px-3 font-mono font-bold text-emerald-700">
                    {formatCurrency(r.monthly_tuition_fee)}
                  </td>
                  <td className="py-2 px-3 font-mono text-slate-800">
                    {formatCurrency(r.admission_fee)}
                  </td>
                  <td className="py-2 px-3 text-slate-700">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-medium text-[11px]">
                      {r.due_day_of_month}th of month
                    </span>
                  </td>
                  <td className="py-2 px-3 font-mono text-amber-700">
                    {formatCurrency(r.late_fee_amount)}
                  </td>
                  <td className="py-2 px-3">
                    <span className="capitalize px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                      {r.student_type}
                    </span>
                  </td>
                  <td className="py-2 px-3">
                    {r.fee_exempt ? (
                      <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 text-[11px]">
                        Yes
                      </span>
                    ) : (
                      <span className="text-slate-500 text-[11px]">No</span>
                    )}
                  </td>
                  <td className="py-2 px-3 text-[11px] text-slate-500 max-w-xs truncate" title={r.uploadMessage}>
                    {r.uploadMessage || (r.isValid ? "Ready" : r.errors.join(", "))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
