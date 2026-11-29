"use client";

import React from "react";
import type { FeeVoucherRecord } from "../../types/voucher";

interface ReceiptSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  voucher: FeeVoucherRecord | null;
}

export const ReceiptSlipModal: React.FC<ReceiptSlipModalProps> = ({
  isOpen,
  onClose,
  voucher,
}) => {
  if (!isOpen || !voucher) return null;

  const totalPaid = voucher.total_payable_before_due + (voucher.late_fee_applied || 0);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-slate-200">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div>
            <h3 className="text-base font-bold">Official Payment Receipt</h3>
            <p className="text-xs text-slate-400">Receipt #{voucher.receipt_no}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Print Receipt
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white text-lg p-1 transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Printable Slip Body */}
        <div className="p-4 sm:p-6 bg-white space-y-4 text-slate-800 text-xs">
          <div className="text-center border-b pb-3 border-slate-200">
            <h2 className="text-base font-black uppercase tracking-wider text-slate-900">
              Haji Abdullah Haroon School
            </h2>
            <p className="text-[10px] text-slate-500 font-medium">
              Fee Collection & Cashier Office • Official Payment Receipt
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px]">
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Receipt Number</span>
              <span className="font-bold font-mono text-emerald-800">{voucher.receipt_no || "N/A"}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Voucher Reference</span>
              <span className="font-mono">{voucher.voucher_no}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Paid Date</span>
              <span>{voucher.paid_date ? new Date(voucher.paid_date).toLocaleDateString() : "N/A"}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Billing Cycle</span>
              <span>{voucher.billing_month}</span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-3 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Student Name:</span>
              <span className="font-bold text-slate-900">{voucher.student_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Father Name:</span>
              <span>{voucher.father_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">GR Number:</span>
              <span className="font-mono font-semibold">{voucher.gr_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Class & Section:</span>
              <span>{voucher.class_name} - {voucher.section}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Student Type:</span>
              <span className="font-semibold">{voucher.student_type}</span>
            </div>
          </div>

          <table className="w-full text-left border border-slate-200 rounded-xl overflow-hidden">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-600 font-bold">
              <tr>
                <th className="p-2">Description</th>
                <th className="p-2 text-right">Amount (PKR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[11px]">
              <tr>
                <td className="p-2">Monthly Tuition Fee</td>
                <td className="p-2 text-right font-mono">{voucher.base_fee.toLocaleString()}</td>
              </tr>
              {voucher.arrears_amount > 0 && (
                <tr>
                  <td className="p-2 text-amber-700">Previous Arrears Carried Forward</td>
                  <td className="p-2 text-right font-mono text-amber-700">{voucher.arrears_amount.toLocaleString()}</td>
                </tr>
              )}
              {voucher.late_fee_applied > 0 && (
                <tr>
                  <td className="p-2 text-rose-700">Late Fee Surcharge (Paid after due date)</td>
                  <td className="p-2 text-right font-mono text-rose-700">{voucher.late_fee_applied.toLocaleString()}</td>
                </tr>
              )}
              <tr className="bg-emerald-50/60 font-bold text-xs text-emerald-950">
                <td className="p-2">TOTAL PAID AMOUNT</td>
                <td className="p-2 text-right font-mono font-black text-emerald-800">PKR {totalPaid.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>

          <div className="pt-4 flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-200">
            <div>
              <span>Cashier / Operator: </span>
              <strong className="text-slate-700">{voucher.collected_by || "OFFICIAL CASHIER"}</strong>
            </div>
            <div className="text-right">
              <p>System Verified & Stamped</p>
              <p className="text-[9px] text-slate-400">Fees once paid are non-refundable.</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-xl cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
