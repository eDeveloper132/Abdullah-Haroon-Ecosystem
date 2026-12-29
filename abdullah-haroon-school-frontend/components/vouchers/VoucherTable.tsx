"use client";

import React, { useState } from "react";
import * as XLSX from "xlsx";
import type { FeeVoucherRecord } from "../../types/voucher";
import { formatCurrency } from "../../utils/formatters";
import { ResponsiveTableContainer } from "../common/ResponsiveTableContainer";
import { PaginationControls } from "../common/PaginationControls";
import { MobileTableDrawer } from "../common/MobileTableDrawer";

interface VoucherTableProps {
  vouchers: FeeVoucherRecord[];
  total?: number;
  page?: number;
  totalPages?: number;
  loading: boolean;
  deletingId?: string | null;
  onPageChange?: (newPage: number) => void;
  onSelectVoucherForPrint: (voucher: FeeVoucherRecord) => void;
  onSelectVoucherForCollect: (voucher: FeeVoucherRecord) => void;
  onDeleteVoucher?: (id: string, voucherNo: string, studentName: string) => void;
  onBatchDeleteVouchers?: (ids: string[]) => void;
  onViewReceipt?: (voucher: FeeVoucherRecord) => void;
  onViewLedger?: (grNumber: string) => void;
}

export const VoucherTable: React.FC<VoucherTableProps> = ({
  vouchers,
  total = 0,
  page = 1,
  totalPages = 1,
  loading,
  deletingId,
  onPageChange,
  onSelectVoucherForPrint,
  onSelectVoucherForCollect,
  onDeleteVoucher,
  onBatchDeleteVouchers,
  onViewReceipt,
  onViewLedger,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drawerVoucher, setDrawerVoucher] = useState<FeeVoucherRecord | null>(null);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(vouchers.map((v) => v._id));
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
    if (selectedIds.length === 0 || !onBatchDeleteVouchers) return;
    const confirmed = confirm(
      `Are you sure you want to permanently delete ${selectedIds.length} selected fee voucher(s)?`
    );
    if (!confirmed) return;
    onBatchDeleteVouchers(selectedIds);
    setSelectedIds([]);
  };

  const handleExportExcel = () => {
    if (vouchers.length === 0) {
      alert("No vouchers available to export.");
      return;
    }

    const exportData = vouchers.map((v) => ({
      "Voucher No": v.voucher_no,
      "Receipt No": v.receipt_no || "N/A",
      "GR Number": v.gr_number,
      "Student Name": v.student_name,
      "Father Name": v.father_name,
      Class: v.class_name,
      "Billing Month": v.billing_month,
      "Monthly Fee (PKR)": v.monthly_fee ?? v.base_fee,
      "Previous Arrears (PKR)": v.previous_arrears ?? v.arrears_amount,
      "Total Payable (PKR)": v.total_payable ?? v.total_payable_before_due,
      "Amount Paid (PKR)": v.amount_paid ?? (v.payment_status === "Paid" ? (v.total_payable ?? v.total_payable_before_due) : 0),
      "Balance Remaining (PKR)": v.balance_remaining ?? (v.payment_status === "Paid" ? 0 : (v.total_payable ?? v.total_payable_before_due)),
      Status: v.payment_status,
      "Paid Date": v.paid_date ? new Date(v.paid_date).toISOString().split("T")[0] : "",
      "Staff Attribution": v.recorded_by_name ? `${v.recorded_by_name} (${v.recorded_by_user_id || "Staff"})` : (v.collected_by || ""),
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Fee_Vouchers");
    XLSX.writeFile(workbook, `Fee_Vouchers_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const allowBatchDelete = Boolean(onBatchDeleteVouchers);
  const allSelected =
    allowBatchDelete &&
    vouchers.length > 0 &&
    vouchers.every((v) => selectedIds.includes(v._id));

  return (
    <div className="space-y-3 print:hidden">
      {/* Top Action Bar for Export and Batch Delete */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {allowBatchDelete && selectedIds.length > 0 ? (
          <div className="p-2.5 px-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3">
            <span className="text-xs font-bold text-rose-900">
              {selectedIds.length} voucher(s) selected
            </span>
            <button
              onClick={() => setSelectedIds([])}
              className="text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Deselect
            </button>
            <button
              onClick={handleBatchDeleteClick}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete Selected ({selectedIds.length})
            </button>
          </div>
        ) : (
          <div className="text-xs text-slate-500">
            Total in Ledger: <strong className="text-slate-800">{total}</strong>
          </div>
        )}

        <button
          onClick={handleExportExcel}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-all cursor-pointer shadow-2xs"
        >
          <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Export Ledger to Excel
        </button>
      </div>

      <ResponsiveTableContainer
        footerSlot={
          onPageChange && (
            <PaginationControls
              page={page}
              totalPages={totalPages}
              totalItems={total}
              itemsLabel="vouchers"
              onPageChange={onPageChange}
            />
          )
        }
      >
        <table className="w-full text-left text-xs text-slate-700 min-w-[1000px]">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                {allowBatchDelete && (
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </th>
                )}
                <th className="py-3 px-3">Voucher #</th>
                <th className="py-3 px-3">Receipt #</th>
                <th className="py-3 px-3">GR #</th>
                <th className="py-3 px-3">Student & Father</th>
                <th className="py-3 px-3">Class</th>
                <th className="py-3 px-3">Month</th>
                <th className="py-3 px-3">Monthly Fee</th>
                <th className="py-3 px-3">Arrears</th>
                <th className="py-3 px-3">Payable</th>
                <th className="py-3 px-3">Paid</th>
                <th className="py-3 px-3">Balance</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={allowBatchDelete ? 14 : 13} className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
                      Loading monthly billing vouchers...
                    </div>
                  </td>
                </tr>
              ) : vouchers.length === 0 ? (
                <tr>
                  <td colSpan={allowBatchDelete ? 14 : 13} className="py-12 text-center text-slate-400">
                    No fee vouchers found for this filter. Click &quot;One-Click Bulk Generate&quot; or &quot;Issue Single Voucher&quot;.
                  </td>
                </tr>
              ) : (
                vouchers.map((v) => {
                  const isSelected = allowBatchDelete && selectedIds.includes(v._id);
                  const monthlyFee = v.monthly_fee ?? v.base_fee ?? 0;
                  const prevArrears = v.previous_arrears ?? v.arrears_amount ?? 0;
                  const totalPayable = v.payment_status === "Exempt" ? 0 : (v.total_payable ?? v.total_payable_before_due ?? (monthlyFee + prevArrears));
                  const amtPaid = v.amount_paid ?? (v.payment_status === "Paid" ? totalPayable : 0);
                  const balRemaining = v.balance_remaining ?? (v.payment_status === "Paid" ? 0 : totalPayable - amtPaid);

                  return (
                    <tr
                      key={v._id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? "bg-emerald-50/40" : ""
                      }`}
                    >
                      {allowBatchDelete && (
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => handleSelectRow(v._id, e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{v.voucher_no}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                        {v.receipt_no ? (
                          <button
                            onClick={() => onViewReceipt && onViewReceipt(v)}
                            className="font-bold text-emerald-700 hover:underline cursor-pointer"
                          >
                            {v.receipt_no}
                          </button>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{v.gr_number}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        <div>{v.student_name}</div>
                        <div className="text-[10px] text-slate-400 font-normal">s/o {v.father_name}</div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-emerald-800">
                        {v.class_name}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">
                        <div>{v.billing_month}</div>
                        {v.voucher_mode === "month_only" ? (
                          <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[9px] font-sans font-bold uppercase">
                            Month Only
                          </span>
                        ) : Array.isArray(v.included_months) && v.included_months.length > 1 ? (
                          <span
                            title={`Months: ${v.included_months.join(", ")}`}
                            className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[9px] font-sans font-bold uppercase"
                          >
                            Gross ({v.included_months.length}m)
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        {v.payment_status === "Exempt" ? "Exempt" : formatCurrency(monthlyFee)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-rose-600">
                        {prevArrears > 0 ? formatCurrency(prevArrears) : "0"}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                        {v.payment_status === "Exempt" ? "Rs. 0" : formatCurrency(totalPayable)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-emerald-700 font-semibold">
                        {amtPaid > 0 ? formatCurrency(amtPaid) : "—"}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-rose-700">
                        {balRemaining > 0 ? formatCurrency(balRemaining) : (v.payment_status === "Paid" ? "Rs. 0" : "—")}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              v.consolidated_into_voucher_no && v.payment_status !== "Paid"
                                ? "bg-indigo-100 text-indigo-800 border border-indigo-200"
                                : v.payment_status === "Paid"
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                : v.payment_status === "Partial"
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : v.payment_status === "Exempt"
                                ? "bg-purple-100 text-purple-800 border border-purple-200"
                                : "bg-rose-100 text-rose-800 border border-rose-200"
                            }`}
                          >
                            {v.consolidated_into_voucher_no && v.payment_status !== "Paid"
                              ? "Consolidated"
                              : v.payment_status}
                          </span>
                          {v.consolidated_into_voucher_no && (
                            <span className="text-[9px] font-mono text-indigo-700">
                              → {v.consolidated_into_voucher_no}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Mobile Drawer Trigger */}
                          <button
                            onClick={() => setDrawerVoucher(v)}
                            title="View Voucher Details in Mobile Drawer"
                            className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition-all cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
                            </svg>
                            <span>Details</span>
                          </button>

                          {/* Desktop Buttons */}
                          <button
                            onClick={() => onSelectVoucherForPrint(v)}
                            title="View & Print 3-Part Strip Voucher"
                            className="hidden sm:inline-flex p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                          </button>

                          {(v.payment_status === "Unpaid" || v.payment_status === "Partial") &&
                            !v.consolidated_into_voucher_no && (
                              <button
                                onClick={() => onSelectVoucherForCollect(v)}
                                title="Collect Fee & Issue Official Receipt"
                                className="hidden sm:inline-flex px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] transition-all cursor-pointer shadow-2xs"
                              >
                                Collect
                              </button>
                            )}

                          {onViewLedger && (
                            <button
                              onClick={() => onViewLedger(v.gr_number)}
                              title="View Student Full Fee Ledger"
                              className="hidden sm:inline-flex p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-all cursor-pointer"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </button>
                          )}

                          {onDeleteVoucher && !v.consolidated_into_voucher_no && (
                            <button
                              onClick={() => onDeleteVoucher(v._id, v.voucher_no, v.student_name)}
                              disabled={deletingId === v._id}
                              title="Delete Voucher"
                              className="hidden sm:inline-flex p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-all cursor-pointer disabled:opacity-50"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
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

      {/* Mobile Drawer for Fee Voucher */}
      <MobileTableDrawer
        isOpen={Boolean(drawerVoucher)}
        onClose={() => setDrawerVoucher(null)}
        title={drawerVoucher ? `Voucher #${drawerVoucher.voucher_no}` : "Voucher Details"}
        subtitle={drawerVoucher ? `${drawerVoucher.student_name} • GR #${drawerVoucher.gr_number} • ${drawerVoucher.class_name}` : undefined}
        badge={
          drawerVoucher && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                drawerVoucher.payment_status === "Paid"
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                  : drawerVoucher.payment_status === "Partial"
                  ? "bg-amber-100 text-amber-800 border border-amber-200"
                  : drawerVoucher.payment_status === "Exempt"
                  ? "bg-purple-100 text-purple-800 border border-purple-200"
                  : "bg-rose-100 text-rose-800 border border-rose-200"
              }`}
            >
              {drawerVoucher.payment_status}
            </span>
          )
        }
        actions={
          drawerVoucher && (
            <div className="w-full grid grid-cols-2 gap-2">
              {(drawerVoucher.payment_status === "Unpaid" || drawerVoucher.payment_status === "Partial") &&
                !drawerVoucher.consolidated_into_voucher_no && (
                  <button
                    onClick={() => {
                      const v = drawerVoucher;
                      setDrawerVoucher(null);
                      onSelectVoucherForCollect(v);
                    }}
                  className="w-full px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95 col-span-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Collect Fee & Issue Receipt
                </button>
              )}

              <button
                onClick={() => {
                  const v = drawerVoucher;
                  setDrawerVoucher(null);
                  onSelectVoucherForPrint(v);
                }}
                className="w-full px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print 3-Part Strip
              </button>

              {onViewLedger && (
                <button
                  onClick={() => {
                    const gr = drawerVoucher.gr_number;
                    setDrawerVoucher(null);
                    onViewLedger(gr);
                  }}
                  className="w-full px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Student Ledger
                </button>
              )}

              {drawerVoucher.receipt_no && onViewReceipt && (
                <button
                  onClick={() => {
                    const v = drawerVoucher;
                    setDrawerVoucher(null);
                    onViewReceipt(v);
                  }}
                  className="w-full px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  View Receipt
                </button>
              )}

              {onDeleteVoucher && !drawerVoucher.consolidated_into_voucher_no && (
                <button
                  onClick={() => {
                    const v = drawerVoucher;
                    setDrawerVoucher(null);
                    onDeleteVoucher(v._id, v.voucher_no, v.student_name);
                  }}
                  disabled={deletingId === drawerVoucher._id}
                  className="w-full px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Delete Voucher
                </button>
              )}
            </div>
          )
        }
      >
        {drawerVoucher && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Billing Month</span>
                <span className="font-bold text-slate-800">{drawerVoucher.billing_month}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Receipt Number</span>
                <span className="font-mono font-bold text-emerald-800">
                  {drawerVoucher.receipt_no || "—"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Student Name</span>
                <span className="font-bold text-slate-900">{drawerVoucher.student_name}</span>
                <span className="text-[10px] text-slate-400 block font-normal">s/o {drawerVoucher.father_name}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Class</span>
                <span className="font-bold text-emerald-800">{drawerVoucher.class_name}</span>
              </div>
            </div>

            {/* Financial breakdown */}
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/90 space-y-1.5 text-xs">
              <div className="flex justify-between items-center text-slate-600">
                <span>Monthly Fee:</span>
                <span className="font-mono font-semibold">
                  {drawerVoucher.payment_status === "Exempt"
                    ? "Exempt (Rs. 0)"
                    : formatCurrency(drawerVoucher.monthly_fee ?? drawerVoucher.base_fee)}
                </span>
              </div>
              <div className="flex justify-between items-center text-rose-600">
                <span>Previous Arrears:</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(drawerVoucher.previous_arrears ?? drawerVoucher.arrears_amount ?? 0)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1.5 border-t border-slate-200 font-bold text-slate-900 text-sm">
                <span>Total Payable:</span>
                <span className="font-mono text-emerald-700">
                  {drawerVoucher.payment_status === "Exempt"
                    ? "Rs. 0"
                    : formatCurrency(drawerVoucher.total_payable ?? drawerVoucher.total_payable_before_due)}
                </span>
              </div>
              <div className="flex justify-between items-center text-emerald-700 font-semibold">
                <span>Amount Paid:</span>
                <span className="font-mono">
                  {formatCurrency(
                    drawerVoucher.amount_paid ??
                      (drawerVoucher.payment_status === "Paid"
                        ? (drawerVoucher.total_payable ?? drawerVoucher.total_payable_before_due)
                        : 0)
                  )}
                </span>
              </div>
              <div className="flex justify-between items-center text-rose-700 font-bold">
                <span>Balance Remaining:</span>
                <span className="font-mono">
                  {formatCurrency(
                    drawerVoucher.balance_remaining ??
                      (drawerVoucher.payment_status === "Paid"
                        ? 0
                        : (drawerVoucher.total_payable ?? drawerVoucher.total_payable_before_due))
                  )}
                </span>
              </div>
            </div>

            {drawerVoucher.recorded_by_name && (
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-xs">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Staff Attribution</span>
                <span className="font-medium text-slate-800">
                  {drawerVoucher.recorded_by_name}{" "}
                  <span className="text-slate-400 font-mono text-[10px]">
                    ({drawerVoucher.recorded_by_user_id || "Staff"})
                  </span>
                </span>
              </div>
            )}
          </div>
        )}
      </MobileTableDrawer>
    </div>
  );
};
