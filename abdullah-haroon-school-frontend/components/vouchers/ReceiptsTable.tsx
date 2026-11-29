"use client";

import React from "react";
import * as XLSX from "xlsx";
import type { FeeVoucherRecord } from "../../types/voucher";
import { formatCurrency } from "../../utils/formatters";

interface ReceiptsTableProps {
  receipts: FeeVoucherRecord[];
  total?: number;
  page?: number;
  totalPages?: number;
  loading: boolean;
  reversingId?: string | null;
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
  onPageChange,
  onPrintReceipt,
  onReversePayment,
}) => {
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
      Class: r.class_name,
      Section: r.section || "A",
      "Billing Month": r.billing_month,
      "Base Fee (PKR)": r.base_fee,
      "Arrears Paid (PKR)": r.arrears_amount,
      "Late Fee Surcharge (PKR)": r.late_fee_applied || 0,
      "Total Amount Paid (PKR)": r.total_payable_before_due + (r.late_fee_applied || 0),
      "Paid Date": r.paid_date ? new Date(r.paid_date).toISOString().split("T")[0] : "",
      "Collector / Cashier": r.collected_by || "OFFICIAL CASHIER",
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

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-3">Receipt No</th>
                <th className="py-3 px-3">Paid Date</th>
                <th className="py-3 px-3">GR No</th>
                <th className="py-3 px-4">Student & Father</th>
                <th className="py-3 px-3">Class</th>
                <th className="py-3 px-3">Month</th>
                <th className="py-3 px-3">Base Fee</th>
                <th className="py-3 px-3">Late Fee</th>
                <th className="py-3 px-3">Total Paid</th>
                <th className="py-3 px-3">Cashier</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
                      Loading official receipts ledger...
                    </div>
                  </td>
                </tr>
              ) : receipts.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    No paid fee receipts recorded yet.
                  </td>
                </tr>
              ) : (
                receipts.map((r) => {
                  const totalPaid = r.total_payable_before_due + (r.late_fee_applied || 0);
                  const isReversing = reversingId === r._id;
                  return (
                    <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-black text-emerald-800">
                        {r.receipt_no}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                        {r.paid_date ? new Date(r.paid_date).toLocaleDateString() : "—"}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{r.gr_number}</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">
                        <div>{r.student_name}</div>
                        <div className="text-[10px] text-slate-400 font-normal">s/o {r.father_name}</div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-emerald-800">
                        {r.class_name} - {r.section || "A"}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{r.billing_month}</td>
                      <td className="py-2.5 px-3 font-mono">{formatCurrency(r.base_fee)}</td>
                      <td className="py-2.5 px-3 font-mono text-rose-600">
                        {r.late_fee_applied ? formatCurrency(r.late_fee_applied) : "0"}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-black text-emerald-700">
                        {formatCurrency(totalPaid)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                        {r.collected_by || "OFFICIAL"}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => onPrintReceipt(r)}
                            title="Print Official Payment Receipt"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold transition-all cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                            Receipt
                          </button>

                          <button
                            onClick={() => onReversePayment(r)}
                            disabled={isReversing}
                            title="Reverse Payment / Refund"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                            </svg>
                            {isReversing ? "..." : "Reverse"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && onPageChange && (
          <div className="p-3.5 border-t border-slate-100 flex items-center justify-between text-xs bg-slate-50/50">
            <span className="text-slate-500">
              Page <span className="font-semibold text-slate-800">{page}</span> of{" "}
              <span className="font-semibold text-slate-800">{totalPages}</span> (Total {total} Receipts)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer text-xs font-medium"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
                className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer text-xs font-medium"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
