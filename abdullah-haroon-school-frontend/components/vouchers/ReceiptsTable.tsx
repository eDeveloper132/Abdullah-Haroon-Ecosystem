"use client";

import React, { useState } from "react";
import * as XLSX from "xlsx";
import type { FeeVoucherRecord } from "../../types/voucher";
import { formatCurrency } from "../../utils/formatters";
import { ResponsiveTableContainer } from "../common/ResponsiveTableContainer";
import { PaginationControls } from "../common/PaginationControls";
import { MobileTableDrawer } from "../common/MobileTableDrawer";

interface ReceiptsTableProps {
  receipts: FeeVoucherRecord[];
  total?: number;
  page?: number;
  totalPages?: number;
  loading: boolean;
  reversingId?: string | null;
  canReverse?: boolean;
  onPageChange?: (newPage: number) => void;
  onPrintReceipt: (voucher: FeeVoucherRecord) => void;
  onReversePayment: (voucher: FeeVoucherRecord) => void;
}

export const ReceiptsTable: React.FC<ReceiptsTableProps> = ({
  receipts,
  total = 0,
  page = 1,
  totalPages = 1,
  loading,
  reversingId,
  canReverse = true,
  onPageChange,
  onPrintReceipt,
  onReversePayment,
}) => {
  const [drawerReceipt, setDrawerReceipt] = useState<FeeVoucherRecord | null>(null);
  const handleExportExcel = () => {
    if (receipts.length === 0) {
      alert("No receipts available to export.");
      return;
    }

    const exportData = receipts.map((r) => ({
      "Receipt Number": r.receipt_no,
      "Voucher Number": r.voucher_no,
      "GR Number": r.gr_number,
      "Student Name": r.student_name,
      "Father Name": r.father_name,
      Class: r.class_name,
      "Billing Month": r.billing_month,
      "Monthly Fee (PKR)": r.monthly_fee ?? r.base_fee,
      "Amount Paid (PKR)": r.amount_paid ?? r.total_payable_before_due,
      "Balance Remaining (PKR)": r.balance_remaining ?? 0,
      "Payment Date": r.payment_date || (r.paid_date ? new Date(r.paid_date).toISOString().split("T")[0] : ""),
      "Payment Time": r.payment_time || "",
      "Recorded By Staff": r.recorded_by_name ? `${r.recorded_by_name} (${r.recorded_by_user_id || "Staff"})` : (r.collected_by || "OFFICIAL CASHIER"),
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Payment_Receipts");
    XLSX.writeFile(workbook, `Receipts_Export_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-xs text-slate-500">
          Total Official Receipts: <strong className="text-slate-800">{total}</strong>
        </div>

        <button
          onClick={handleExportExcel}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-all cursor-pointer shadow-2xs"
        >
          <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Export Receipts to Excel
        </button>
      </div>

      <ResponsiveTableContainer
        footerSlot={
          onPageChange && (
            <PaginationControls
              page={page}
              totalPages={totalPages}
              totalItems={total}
              itemsLabel="receipts"
              onPageChange={onPageChange}
            />
          )
        }
      >
        <table className="w-full text-left text-xs text-slate-700 min-w-[950px]">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-3">Receipt #</th>
                <th className="py-3 px-3">Date & Time</th>
                <th className="py-3 px-3">Voucher #</th>
                <th className="py-3 px-3">GR #</th>
                <th className="py-3 px-4">Student & Father</th>
                <th className="py-3 px-3">Class</th>
                <th className="py-3 px-3">Month</th>
                <th className="py-3 px-3">Monthly Fee</th>
                <th className="py-3 px-3">Amount Received</th>
                <th className="py-3 px-3">Balance Due</th>
                <th className="py-3 px-3">Staff Attribution</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
                      Loading official receipts ledger...
                    </div>
                  </td>
                </tr>
              ) : receipts.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">
                    No paid fee receipts recorded yet.
                  </td>
                </tr>
              ) : (
                receipts.map((r) => {
                  const monthlyFee = r.monthly_fee ?? r.base_fee ?? 0;
                  const amtPaid = r.amount_paid ?? (r.total_payable_before_due || monthlyFee);
                  const balRemaining = r.balance_remaining ?? 0;
                  const isReversing = reversingId === r._id;
                  const dateStr = r.payment_date || (r.paid_date ? new Date(r.paid_date).toISOString().split("T")[0] : "—");
                  const timeStr = r.payment_time || (r.paid_date ? new Date(r.paid_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "");

                  return (
                    <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-black text-emerald-800">
                        {r.receipt_no}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                        <div>{dateStr}</div>
                        {timeStr && <div className="text-[10px] text-slate-400">{timeStr}</div>}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 font-semibold">{r.voucher_no}</td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{r.gr_number}</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">
                        <div>{r.student_name}</div>
                        <div className="text-[10px] text-slate-400 font-normal">s/o {r.father_name}</div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-emerald-800">
                        {r.class_name}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{r.billing_month}</td>
                      <td className="py-2.5 px-3 font-mono">{formatCurrency(monthlyFee)}</td>
                      <td className="py-2.5 px-3 font-mono font-black text-emerald-700">
                        {formatCurrency(amtPaid)}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-rose-700">
                        {balRemaining > 0 ? formatCurrency(balRemaining) : "Rs. 0"}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-700">
                        {r.recorded_by_name ? (
                          <div className="font-medium text-slate-800">
                            {r.recorded_by_name}
                            <span className="text-[10px] text-slate-400 font-mono ml-1">({r.recorded_by_user_id || "Staff"})</span>
                          </div>
                        ) : (
                          <span className="font-mono text-slate-500">{r.collected_by || "OFFICIAL"}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Mobile Drawer Trigger */}
                          <button
                            onClick={() => setDrawerReceipt(r)}
                            title="View Receipt Details in Mobile Drawer"
                            className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition-all cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
                            </svg>
                            <span>Details</span>
                          </button>

                          {/* Desktop Buttons */}
                          <button
                            onClick={() => onPrintReceipt(r)}
                            title="Print Official Payment Receipt"
                            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold transition-all cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                            Receipt
                          </button>

                          {canReverse && (
                            <button
                              onClick={() => onReversePayment(r)}
                              disabled={isReversing}
                              title="Reverse Payment / Refund"
                              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                              </svg>
                              {isReversing ? "..." : "Reverse"}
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

      {/* Mobile Drawer for Official Receipt */}
      <MobileTableDrawer
        isOpen={Boolean(drawerReceipt)}
        onClose={() => setDrawerReceipt(null)}
        title={drawerReceipt ? `Receipt #${drawerReceipt.receipt_no}` : "Receipt Details"}
        subtitle={drawerReceipt ? `${drawerReceipt.student_name} • GR #${drawerReceipt.gr_number} • ${drawerReceipt.class_name}` : undefined}
        badge={
          <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
            Paid Receipt
          </span>
        }
        actions={
          drawerReceipt && (
            <div className="w-full grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  const r = drawerReceipt;
                  setDrawerReceipt(null);
                  onPrintReceipt(r);
                }}
                className={`${canReverse ? "" : "col-span-2"} w-full px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print Receipt
              </button>

              {canReverse && (
                <button
                  onClick={() => {
                    const r = drawerReceipt;
                    setDrawerReceipt(null);
                    onReversePayment(r);
                  }}
                  disabled={reversingId === drawerReceipt._id}
                  className="w-full px-3 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                  </svg>
                  {reversingId === drawerReceipt._id ? "Reversing..." : "Reverse Payment"}
                </button>
              )}
            </div>
          )
        }
      >
        {drawerReceipt && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Payment Date</span>
                <span className="font-mono font-bold text-slate-800">
                  {drawerReceipt.payment_date ||
                    (drawerReceipt.paid_date ? new Date(drawerReceipt.paid_date).toLocaleDateString() : "—")}
                </span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Exact Time</span>
                <span className="font-mono font-bold text-slate-800">
                  {drawerReceipt.payment_time ||
                    (drawerReceipt.paid_date
                      ? new Date(drawerReceipt.paid_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                      : "—")}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Voucher Number</span>
                <span className="font-mono font-bold text-slate-800">{drawerReceipt.voucher_no}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Billing Month</span>
                <span className="font-bold text-slate-800">{drawerReceipt.billing_month}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Student Name</span>
                <span className="font-bold text-slate-900">{drawerReceipt.student_name}</span>
                <span className="text-[10px] text-slate-400 block font-normal">s/o {drawerReceipt.father_name}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Class</span>
                <span className="font-bold text-emerald-800">{drawerReceipt.class_name}</span>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/90 space-y-1.5 text-xs">
              <div className="flex justify-between items-center text-slate-600">
                <span>Monthly Fee:</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(drawerReceipt.monthly_fee ?? drawerReceipt.base_fee)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1.5 border-t border-slate-200 font-bold text-slate-900 text-sm">
                <span>Amount Received:</span>
                <span className="font-mono text-emerald-700">
                  {formatCurrency(drawerReceipt.amount_paid ?? drawerReceipt.total_payable_before_due)}
                </span>
              </div>
              <div className="flex justify-between items-center text-rose-700 font-semibold">
                <span>Balance Remaining:</span>
                <span className="font-mono">
                  {formatCurrency(drawerReceipt.balance_remaining ?? 0)}
                </span>
              </div>
            </div>

            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-xs">
              <span className="text-[10px] text-slate-500 font-semibold uppercase block">Staff Attribution</span>
              <span className="font-medium text-slate-800">
                {drawerReceipt.recorded_by_name ? (
                  <>
                    {drawerReceipt.recorded_by_name}{" "}
                    <span className="text-slate-400 font-mono text-[10px]">
                      ({drawerReceipt.recorded_by_user_id || "Staff"})
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-slate-600">{drawerReceipt.collected_by || "OFFICIAL"}</span>
                )}
              </span>
            </div>
          </div>
        )}
      </MobileTableDrawer>
    </div>
  );
};
