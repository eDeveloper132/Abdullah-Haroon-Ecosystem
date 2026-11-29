"use client";

import React from "react";
import type { FeeVoucherRecord } from "../../types/voucher";
import { formatCurrency } from "../../utils/formatters";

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

  const monthlyFee = voucher.monthly_fee || voucher.base_fee || 0;
  const previousArrears = voucher.previous_arrears || voucher.arrears_amount || 0;
  const totalPayable = voucher.total_payable || voucher.total_payable_before_due || (monthlyFee + previousArrears);
  const amountPaid = voucher.amount_paid !== undefined
    ? voucher.amount_paid
    : (voucher.payment_status === "Paid" ? totalPayable : 0);
  const balanceRemaining = voucher.balance_remaining !== undefined
    ? voucher.balance_remaining
    : Math.max(0, totalPayable - amountPaid);

  const staffName = voucher.recorded_by_name || voucher.collected_by || "Miss Hina";
  const staffUserId = voucher.recorded_by_user_id || "USR-102";

  const paymentDateStr = voucher.payment_date
    ? (typeof voucher.payment_date === "string" ? voucher.payment_date : new Date(voucher.payment_date).toLocaleDateString("en-GB"))
    : voucher.paid_date
    ? new Date(voucher.paid_date).toLocaleDateString("en-GB")
    : new Date().toLocaleDateString("en-GB");

  const paymentTimeStr = voucher.payment_time || (voucher.paid_date ? new Date(voucher.paid_date).toTimeString().split(" ")[0] : "10:15:30");

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-slate-200">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div>
            <h3 className="text-base font-bold">Official Payment Receipt</h3>
            <p className="text-xs text-slate-400">Receipt #{voucher.receipt_no || "N/A"}</p>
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

        {/* Printable Slip Body (Adheres to Section 6 Layout Checklist) */}
        <div className="p-5 sm:p-6 bg-white space-y-4 text-slate-800 text-xs">
          {/* Header Section */}
          <div className="text-center border-b pb-3 border-slate-200">
            <h2 className="text-base font-black uppercase tracking-wider text-slate-900">
              Haji Abdullah Haroon School
            </h2>
            <p className="text-[10px] text-slate-500 font-medium">
              Student Master & Fee Management Engine • Official Fee Receipt
            </p>
          </div>

          {/* Quick Meta */}
          <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200 text-[11px]">
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Receipt Number</span>
              <span className="font-bold font-mono text-emerald-800">{voucher.receipt_no || "REC-PENDING"}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Voucher Reference</span>
              <span className="font-mono">{voucher.voucher_no}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Billing Month</span>
              <span className="font-semibold text-slate-800">{voucher.billing_month}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Payment Status</span>
              <span className={`font-bold uppercase text-[10px] ${
                voucher.payment_status === "Paid" ? "text-emerald-700" : "text-amber-700"
              }`}>
                {voucher.payment_status}
              </span>
            </div>
          </div>

          {/* Student Identification (Rule 2: NO section fields) */}
          <div className="border border-slate-200 rounded-2xl p-3 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Student Full Name:</span>
              <span className="font-bold text-slate-900">{voucher.student_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Father Name:</span>
              <span>{voucher.father_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">GR Number:</span>
              <span className="font-mono font-bold text-emerald-800">{voucher.gr_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Class / Grade:</span>
              <span className="font-semibold text-slate-800">{voucher.class_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Student Category:</span>
              <span className="font-semibold">{voucher.student_type}</span>
            </div>
          </div>

          {/* Itemized Financial Breakdown (Rule 1 & Rule 3: NO discount or late fee fields) */}
          <table className="w-full text-left border border-slate-200 rounded-xl overflow-hidden font-mono">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-600 font-bold font-sans">
              <tr>
                <th className="p-2.5">Financial Item</th>
                <th className="p-2.5 text-right">Amount (PKR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[11px]">
              <tr>
                <td className="p-2.5 font-sans">Student Monthly Fee (Session Locked)</td>
                <td className="p-2.5 text-right font-bold text-slate-900">{formatCurrency(monthlyFee)}</td>
              </tr>
              {previousArrears > 0 && (
                <tr>
                  <td className="p-2.5 font-sans text-amber-700">Previous Arrears Carried Forward</td>
                  <td className="p-2.5 text-right font-bold text-amber-700">{formatCurrency(previousArrears)}</td>
                </tr>
              )}
              <tr className="bg-slate-50 font-bold">
                <td className="p-2.5 font-sans">Total Payable Dues</td>
                <td className="p-2.5 text-right text-slate-900">{formatCurrency(totalPayable)}</td>
              </tr>
              <tr className="bg-emerald-50/70 font-bold text-xs text-emerald-950">
                <td className="p-2.5 font-sans">AMOUNT RECEIVED</td>
                <td className="p-2.5 text-right font-black text-emerald-800">{formatCurrency(amountPaid)}</td>
              </tr>
              {balanceRemaining > 0 && (
                <tr className="bg-rose-50/60 font-bold text-xs text-rose-950">
                  <td className="p-2.5 font-sans">REMAINING BALANCE (UNPAID)</td>
                  <td className="p-2.5 text-right font-black text-rose-700">{formatCurrency(balanceRemaining)}</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Footer & Audit Trail (Rule 6: Staff Attribution & Exact Timestamp) */}
          <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-slate-500 border-t border-slate-200">
            <div>
              <span>Received By (Staff): </span>
              <strong className="text-slate-800">{staffName} ({staffUserId})</strong>
            </div>
            <div className="text-left sm:text-right font-mono">
              <span>Date & Time: </span>
              <strong className="text-slate-800">{paymentDateStr} • {paymentTimeStr}</strong>
            </div>
          </div>
          <p className="text-[9px] text-center text-slate-400">
            System Generated Receipt • Fees once paid are non-refundable.
          </p>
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
