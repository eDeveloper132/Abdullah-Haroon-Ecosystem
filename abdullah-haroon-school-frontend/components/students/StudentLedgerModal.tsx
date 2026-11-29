"use client";

import React, { useState, useEffect } from "react";
import { getStudentLedgerApi } from "../../services/api/studentApi";
import { formatCurrency } from "../../utils/formatters";
import type { StudentLedgerData } from "../../types/student";

interface StudentLedgerModalProps {
  isOpen: boolean;
  onClose: () => void;
  grNumber: string | null;
}

export const StudentLedgerModal: React.FC<StudentLedgerModalProps> = ({
  isOpen,
  onClose,
  grNumber,
}) => {
  const [data, setData] = useState<StudentLedgerData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && grNumber) {
      loadLedger(grNumber);
    } else {
      setData(null);
      setError("");
    }
  }, [isOpen, grNumber]);

  const loadLedger = async (gr: string) => {
    setLoading(true);
    setError("");
    const res = await getStudentLedgerApi(gr);
    setLoading(false);
    if (res.success && res.data) {
      setData(res.data);
    } else {
      setError(res.message || "Failed to load student fee ledger.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-mono text-[11px] font-bold">
                LEDGER
              </span>
              <h3 className="text-base sm:text-lg font-bold">Individual Student Fee Statement</h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Comprehensive billing breakdown, payment history, and live outstanding balance
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-sm font-bold cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-500 font-medium">Retrieving student ledger records...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700">
              {error}
            </div>
          ) : data ? (
            <>
              {/* Profile Card */}
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-base font-bold text-slate-900">{data.student.student_name}</h4>
                    <span className="font-mono text-xs px-2 py-0.5 bg-white border border-slate-200 rounded-md font-semibold text-slate-700">
                      GR #{data.student.gr_number}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        String(data.student.status).toLowerCase() === "left"
                          ? "bg-rose-100 text-rose-700 border border-rose-200"
                          : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                      }`}
                    >
                      {String(data.student.status).toLowerCase() === "left" ? "Left / Archive" : "Active"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Father: <span className="text-slate-700 font-medium">{data.student.father_name}</span> • Class:{" "}
                    <span className="text-slate-700 font-semibold">{data.student.class_name}</span> • Category:{" "}
                    <span className="text-slate-700 font-semibold">{data.student.student_type}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    Print Statement
                  </button>
                </div>
              </div>

              {/* Financial KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Agreed Monthly Fee</span>
                  <p className="text-base sm:text-lg font-black text-slate-900 mt-1">
                    {formatCurrency(data.summary.monthly_fee)}
                  </p>
                  <span className="text-[10px] text-slate-500">Fixed for session</span>
                </div>

                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Total Billed</span>
                  <p className="text-base sm:text-lg font-black text-slate-800 mt-1">
                    {formatCurrency(data.summary.totalBilled)}
                  </p>
                  <span className="text-[10px] text-slate-500">{data.summary.totalVouchers} vouchers</span>
                </div>

                <div className="bg-white p-3.5 rounded-2xl border border-emerald-100 bg-emerald-50/20 shadow-2xs">
                  <span className="text-[10px] uppercase font-bold text-emerald-600 block tracking-wider">Total Paid</span>
                  <p className="text-base sm:text-lg font-black text-emerald-700 mt-1">
                    {formatCurrency(data.summary.totalPaid)}
                  </p>
                  <span className="text-[10px] text-emerald-600/80">{data.summary.totalPayments} receipts</span>
                </div>

                <div className={`p-3.5 rounded-2xl border shadow-2xs ${
                  data.summary.currentBalanceDue > 0
                    ? "bg-rose-50/40 border-rose-200 text-rose-900"
                    : "bg-emerald-50/40 border-emerald-200 text-emerald-900"
                }`}>
                  <span className="text-[10px] uppercase font-bold block tracking-wider opacity-80">
                    Current Balance Due
                  </span>
                  <p className="text-base sm:text-lg font-black mt-1">
                    {formatCurrency(data.summary.currentBalanceDue)}
                  </p>
                  <span className="text-[10px] font-semibold">
                    {data.summary.currentBalanceDue > 0 ? "Outstanding balance" : "Fully Clear"}
                  </span>
                </div>
              </div>

              {/* Monthly Fee Vouchers Breakdown */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Monthly Billing Vouchers
                  </h4>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {data.vouchers.length} Billing Record(s)
                  </span>
                </div>

                {data.vouchers.length === 0 ? (
                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
                    No billing vouchers issued yet for this student.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="p-3">Month</th>
                          <th className="p-3">Voucher #</th>
                          <th className="p-3 text-right">Monthly Fee</th>
                          <th className="p-3 text-right">Prior Arrears</th>
                          <th className="p-3 text-right">Total Payable</th>
                          <th className="p-3 text-right">Paid</th>
                          <th className="p-3 text-right">Balance</th>
                          <th className="p-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono">
                        {data.vouchers.map((v: any) => {
                          const fee = v.monthly_fee || v.base_fee || 0;
                          const arrears = v.previous_arrears || v.arrears_amount || 0;
                          const total = v.total_payable || v.total_payable_before_due || (fee + arrears);
                          const paid = v.amount_paid !== undefined ? v.amount_paid : (v.payment_status === "Paid" ? total : 0);
                          const balance = v.balance_remaining !== undefined ? v.balance_remaining : Math.max(0, total - paid);

                          return (
                            <tr key={v._id || v.voucher_no} className="hover:bg-slate-50/60">
                              <td className="p-3 font-sans font-semibold text-slate-900">{v.billing_month}</td>
                              <td className="p-3 text-slate-600">{v.voucher_no}</td>
                              <td className="p-3 text-right">{formatCurrency(fee)}</td>
                              <td className="p-3 text-right text-amber-700">{formatCurrency(arrears)}</td>
                              <td className="p-3 text-right font-bold text-slate-900">{formatCurrency(total)}</td>
                              <td className="p-3 text-right text-emerald-700">{formatCurrency(paid)}</td>
                              <td className={`p-3 text-right font-bold ${balance > 0 ? "text-rose-600" : "text-slate-400"}`}>
                                {formatCurrency(balance)}
                              </td>
                              <td className="p-3 text-center">
                                <span
                                  className={`text-[10px] font-sans font-bold px-2 py-0.5 rounded-full ${
                                    v.payment_status === "Paid"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : v.payment_status === "Partial"
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-rose-100 text-rose-800"
                                  }`}
                                >
                                  {v.payment_status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Payment Receipts History */}
              {data.payments && data.payments.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Payment Receipts Audit Log
                  </h4>
                  <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="p-3">Receipt #</th>
                          <th className="p-3">Voucher #</th>
                          <th className="p-3 text-right">Amount Received</th>
                          <th className="p-3">Payment Date & Time</th>
                          <th className="p-3">Recorded By (Staff)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono">
                        {data.payments.map((p: any) => (
                          <tr key={p._id || p.receipt_no} className="hover:bg-slate-50/60">
                            <td className="p-3 font-bold text-emerald-800">{p.receipt_no}</td>
                            <td className="p-3 text-slate-600">{p.voucher_no}</td>
                            <td className="p-3 text-right font-bold text-emerald-700">{formatCurrency(p.amount_received)}</td>
                            <td className="p-3 font-sans text-slate-600">
                              {p.payment_date} • <span className="font-mono text-[11px]">{p.payment_time}</span>
                            </td>
                            <td className="p-3 font-sans text-slate-700">
                              {p.recorded_by_name} <span className="text-slate-400 text-[11px]">({p.recorded_by_user_id})</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-xl cursor-pointer transition-colors"
          >
            Close Ledger
          </button>
        </div>
      </div>
    </div>
  );
};
