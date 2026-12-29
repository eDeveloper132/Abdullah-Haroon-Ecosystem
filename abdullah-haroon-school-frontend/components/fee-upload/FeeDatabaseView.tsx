"use client";

import React, { useState } from "react";
import * as XLSX from "xlsx";
import type { FeeStructureRecord, FeeStatsData } from "../../types/fee";
import { formatCurrency } from "../../utils/formatters";
import { ResponsiveTableContainer } from "../common/ResponsiveTableContainer";
import { PaginationControls } from "../common/PaginationControls";
import { MobileTableDrawer } from "../common/MobileTableDrawer";

interface FeeDatabaseViewProps {
  readOnly?: boolean;
  feeList: FeeStructureRecord[];
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  search: string;
  stats: FeeStatsData | null;
  deletingId?: string | null;
  onSearchChange: (q: string) => void;
  onPageChange: (newPage: number) => void;
  onRefresh: () => void;
  onDeleteFee: (id: string, className: string) => void;
  onBatchDeleteFees: (ids: string[]) => void;
  onEditFee: (fee: FeeStructureRecord) => void;
}

export const FeeDatabaseView: React.FC<FeeDatabaseViewProps> = ({
  readOnly = false,
  feeList,
  total,
  page,
  totalPages,
  loading,
  search,
  stats,
  deletingId,
  onSearchChange,
  onPageChange,
  onRefresh,
  onDeleteFee,
  onBatchDeleteFees,
  onEditFee,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drawerFee, setDrawerFee] = useState<FeeStructureRecord | null>(null);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(feeList.map((f) => f._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const handleBatchDeleteClick = () => {
    if (selectedIds.length === 0) return;
    const confirmed = confirm(
      `Are you sure you want to permanently delete ${selectedIds.length} selected fee structure(s)?`
    );
    if (!confirmed) return;
    onBatchDeleteFees(selectedIds);
    setSelectedIds([]);
  };

  const handleExportExcel = () => {
    if (feeList.length === 0) {
      alert("No fee structure records available to export.");
      return;
    }

    const exportData = feeList.map((f) => ({
      "Class Name": f.class_name,
      "Monthly Tuition Fee (PKR)": f.monthly_tuition_fee,
      "Admission Fee (PKR)": f.admission_fee,
      "Due Day of Month": f.due_day_of_month,
      "Late Fee Surcharge (PKR)": f.late_fee_amount,
      Category: f.student_type || "Regular",
      "Last Updated": f.updatedAt
        ? new Date(f.updatedAt).toISOString().split("T")[0]
        : "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Fee_Structures");
    XLSX.writeFile(workbook, `Fee_Structures_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const allSelected =
    feeList.length > 0 && feeList.every((f) => selectedIds.includes(f._id));

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Configured Class Fee Structures</h2>
          <p className="text-xs text-slate-600 mt-1">
            Official class fee rates, due dates, penalty thresholds, and export controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl text-xs font-semibold text-indigo-800 transition-all cursor-pointer"
          >
            <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export to Excel
          </button>

          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-all cursor-pointer"
          >
            <svg className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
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

      {/* Batch Action Bar */}
      {!readOnly && selectedIds.length > 0 && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
            <span className="text-xs font-bold text-rose-900">
              {selectedIds.length} fee structure(s) selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedIds([])}
              className="px-3 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
            >
              Deselect All
            </button>
            <button
              onClick={handleBatchDeleteClick}
              className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete Selected ({selectedIds.length})
            </button>
          </div>
        </div>
      )}

      {/* Table Container */}
      <ResponsiveTableContainer
        headerSlot={
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <input
                type="text"
                placeholder="Search by class name..."
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
              <svg className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            <div className="text-xs text-slate-500">
              Total Classes: <span className="font-bold text-slate-800">{total}</span>
            </div>
          </div>
        }
        footerSlot={
          <PaginationControls
            page={page}
            totalPages={totalPages}
            totalItems={total}
            itemsLabel="classes"
            onPageChange={onPageChange}
          />
        }
      >
        <table className="w-full text-left text-xs text-slate-700 min-w-[700px]">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                {!readOnly && (
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                )}
                <th className="py-3 px-4">Class Name</th>
                <th className="py-3 px-4">Monthly Tuition</th>
                <th className="py-3 px-4">Admission Fee</th>
                <th className="py-3 px-4">Due Day</th>
                <th className="py-3 px-4">Late Fine</th>
                <th className="py-3 px-4">Default Category</th>
                <th className="py-3 px-4">Last Updated</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={readOnly ? 8 : 9} className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                      Loading fee structures...
                    </div>
                  </td>
                </tr>
              ) : feeList.length === 0 ? (
                <tr>
                  <td colSpan={readOnly ? 8 : 9} className="py-12 text-center text-slate-400">
                    No class fee structures configured yet.
                  </td>
                </tr>
              ) : (
                feeList.map((f) => {
                  const isSelected = !readOnly && selectedIds.includes(f._id);
                  return (
                    <tr
                      key={f._id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? "bg-indigo-50/40" : ""
                      }`}
                    >
                      {!readOnly && (
                        <td className="py-3 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => handleSelectRow(f._id, e.target.checked)}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </td>
                      )}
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
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Mobile Drawer Trigger */}
                          <button
                            onClick={() => setDrawerFee(f)}
                            title="View Details in Mobile Drawer"
                            className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold transition-all cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
                            </svg>
                            <span>Details</span>
                          </button>

                          {/* Desktop Buttons */}
                          {readOnly ? (
                            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-semibold">
                              Read-only
                            </span>
                          ) : (
                            <>
                              <button
                                onClick={() => onEditFee(f)}
                                title="Edit Fee Structure"
                                className="hidden sm:inline-flex p-1 text-slate-500 hover:text-indigo-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>

                              <button
                                onClick={() => onDeleteFee(f._id, f.class_name)}
                                disabled={deletingId === f._id}
                                title="Delete Fee Structure"
                                className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50"
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                {deletingId === f._id ? "..." : "Delete"}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
      </ResponsiveTableContainer>

      {/* Mobile Drawer for Class Fee Structure */}
      <MobileTableDrawer
        isOpen={Boolean(drawerFee)}
        onClose={() => setDrawerFee(null)}
        title={drawerFee ? `Class: ${drawerFee.class_name}` : "Fee Structure Details"}
        subtitle={drawerFee ? `Category: ${drawerFee.student_type || "Regular"}` : undefined}
        actions={
          !readOnly && drawerFee && (
            <div className="w-full grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  const f = drawerFee;
                  setDrawerFee(null);
                  onEditFee(f);
                }}
                className="w-full px-3 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit Structure
              </button>

              <button
                onClick={() => {
                  const f = drawerFee;
                  setDrawerFee(null);
                  onDeleteFee(f._id, f.class_name);
                }}
                disabled={deletingId === drawerFee._id}
                className="w-full px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete
              </button>
            </div>
          )
        }
      >
        {drawerFee && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Monthly Tuition Fee</span>
                <span className="font-mono font-bold text-emerald-700 text-sm">
                  {formatCurrency(drawerFee.monthly_tuition_fee)}
                </span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Admission Fee</span>
                <span className="font-mono font-bold text-slate-800">
                  {formatCurrency(drawerFee.admission_fee)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Due Day</span>
                <span className="font-medium text-slate-800">
                  {drawerFee.due_day_of_month}th of every month
                </span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Last Updated</span>
                <span className="font-mono text-slate-700">
                  {drawerFee.updatedAt ? new Date(drawerFee.updatedAt).toLocaleDateString() : "—"}
                </span>
              </div>
            </div>
          </div>
        )}
      </MobileTableDrawer>
    </div>
  );
};
