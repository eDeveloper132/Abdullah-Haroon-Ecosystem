"use client";

import React from "react";
import type { FeeVoucherRecord } from "../../types/voucher";
import { formatCurrency } from "../../utils/formatters";

interface VoucherTableProps {
  vouchers: FeeVoucherRecord[];
  loading: boolean;
  onSelectVoucherForPrint: (voucher: FeeVoucherRecord) => void;
  onSelectVoucherForCollect: (voucher: FeeVoucherRecord) => void;
}

export const VoucherTable: React.FC<VoucherTableProps> = ({
  vouchers,
  loading,
  onSelectVoucherForPrint,
  onSelectVoucherForCollect,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden print:hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-700">
          <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
            <tr>
              <th className="py-3 px-3">Voucher No</th>
              <th className="py-3 px-3">Receipt No</th>
              <th className="py-3 px-3">GR No</th>
              <th className="py-3 px-3">Student Name</th>
              <th className="py-3 px-3">Class - Sec</th>
              <th className="py-3 px-3">Month</th>
              <th className="py-3 px-3">Base Fee</th>
              <th className="py-3 px-3">Arrears</th>
              <th className="py-3 px-3">Payable (Due)</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={11} className="py-12 text-center text-slate-400">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
                    Loading monthly billing vouchers...
                  </div>
                </td>
              </tr>
            ) : vouchers.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-12 text-center text-slate-400">
                  No fee vouchers found for this filter. Click &quot;One-Click Bulk Generate&quot; to create monthly vouchers.
                </td>
              </tr>
            ) : (
              vouchers.map((v) => (
                <tr key={v._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{v.voucher_no}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                    {v.receipt_no || "—"}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{v.gr_number}</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900">
                    <div>{v.student_name}</div>
                    <div className="text-[10px] text-slate-400 font-normal">s/o {v.father_name}</div>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-emerald-800">
                    {v.class_name} - {v.section || "A"}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">{v.billing_month}</td>
                  <td className="py-2.5 px-3 font-mono">
                    {v.payment_status === "Exempt" ? "Exempt" : formatCurrency(v.base_fee)}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-rose-600">
                    {v.arrears_amount > 0 ? formatCurrency(v.arrears_amount) : "0"}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                    {v.payment_status === "Exempt"
                      ? "Rs. 0"
                      : formatCurrency(v.total_payable_before_due)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        v.payment_status === "Paid"
                          ? "bg-emerald-100 text-emerald-800"
                          : v.payment_status === "Exempt"
                          ? "bg-purple-100 text-purple-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {v.payment_status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => onSelectVoucherForPrint(v)}
                        title="View & Print 3-Part Strip Voucher"
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                        </svg>
                      </button>

                      {v.payment_status === "Unpaid" && (
                        <button
                          onClick={() => onSelectVoucherForCollect(v)}
                          title="Collect Fee & Issue Receipt"
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] transition-all cursor-pointer shadow-2xs"
                        >
                          Collect
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
