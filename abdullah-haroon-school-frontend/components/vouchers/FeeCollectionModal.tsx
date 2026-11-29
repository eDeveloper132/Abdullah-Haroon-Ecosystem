"use client";

import React, { useState, useEffect } from "react";
import type { FeeVoucherRecord, CollectFeeResponse } from "../../types/voucher";
import { collectFeeApi } from "../../services/api/voucherApi";
import { formatCurrency } from "../../utils/formatters";

interface FeeCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialVoucher?: FeeVoucherRecord | null;
}

const STAFF_MEMBERS = [
  { id: "USR-102", name: "Miss Hina", role: "Accountant" },
  { id: "USR-101", name: "Sir Saleh Muhammad", role: "Principal" },
  { id: "USR-100", name: "Muhammad Ahsan Ali", role: "IT Auditor" },
  { id: "USR-103", name: "Official Cashier Desk", role: "Cashier" },
];

export const FeeCollectionModal: React.FC<FeeCollectionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialVoucher,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedStaff, setSelectedStaff] = useState(STAFF_MEMBERS[0]);
  const [paymentAmount, setPaymentAmount] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState<string>("Cash");
  const [notes, setNotes] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [response, setResponse] = useState<CollectFeeResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    if (initialVoucher) {
      setSearchTerm(initialVoucher.voucher_no);
      const total = initialVoucher.total_payable || initialVoucher.total_payable_before_due || 0;
      const paid = initialVoucher.amount_paid || 0;
      const balance = initialVoucher.balance_remaining !== undefined && initialVoucher.balance_remaining !== null
        ? initialVoucher.balance_remaining
        : Math.max(0, total - paid);
      setPaymentAmount(balance);
    } else {
      setSearchTerm("");
      setPaymentAmount("");
    }
    setResponse(null);
    setErrorMsg("");
  }, [initialVoucher, isOpen]);

  if (!isOpen) return null;

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      setErrorMsg("Please enter a Voucher Number or Student GR Number.");
      return;
    }

    if (paymentAmount === "" || Number(paymentAmount) <= 0) {
      setErrorMsg("Please enter a valid payment amount greater than PKR 0.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setResponse(null);

    const isVch = searchTerm.trim().toUpperCase().startsWith("VCH-");
    const res = await collectFeeApi({
      voucher_no: isVch ? searchTerm.trim() : undefined,
      gr_number: !isVch ? searchTerm.trim() : undefined,
      operatorId: selectedStaff?.id || "USR-102",
      operatorName: selectedStaff?.name || "Miss Hina",
      payment_amount: Number(paymentAmount),
      payment_method: paymentMethod,
      notes: notes.trim() || undefined,
      postingDate: new Date().toISOString(),
    });

    setLoading(false);
    if (res.success) {
      setResponse(res);
      onSuccess();
    } else {
      setErrorMsg(res.message || "Failed to collect payment.");
    }
  };

  const currentTotal = initialVoucher ? (initialVoucher.total_payable || initialVoucher.total_payable_before_due || 0) : null;
  const currentPaid = initialVoucher ? (initialVoucher.amount_paid || 0) : 0;
  const currentBalance = initialVoucher ? (initialVoucher.balance_remaining !== undefined ? initialVoucher.balance_remaining : Math.max(0, (currentTotal || 0) - currentPaid)) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              COLLECTION DESK
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1">Fee Collection & Receipt Issuance</h3>
            <p className="text-xs text-slate-500">Supports full and partial payments with exact server audit trail</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {!response ? (
          <form onSubmit={handleCollect} className="space-y-4 pt-4">
            {/* Student & Voucher Details Preview (if opened from table row) */}
            {initialVoucher && (
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 text-sm">{initialVoucher.student_name}</span>
                  <span className="font-mono text-emerald-800 font-bold bg-white px-2 py-0.5 rounded border border-slate-200">
                    GR #{initialVoucher.gr_number}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-600 text-[11px] pt-1 border-t border-slate-200">
                  <div>Class: <strong className="text-slate-800">{initialVoucher.class_name}</strong></div>
                  <div>Billing Cycle: <strong className="text-slate-800">{initialVoucher.billing_month}</strong></div>
                  <div>Monthly Fee: <strong className="text-slate-800">{formatCurrency(initialVoucher.monthly_fee || initialVoucher.base_fee || 0)}</strong></div>
                  <div>Prior Arrears: <strong className="text-amber-700">{formatCurrency(initialVoucher.previous_arrears || initialVoucher.arrears_amount || 0)}</strong></div>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200 text-xs font-semibold">
                  <span className="text-slate-500">Total Payable: {formatCurrency(currentTotal || 0)}</span>
                  <span className="text-rose-700 font-bold">Remaining Due: {formatCurrency(currentBalance || 0)}</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Voucher Number or Student GR Number *
              </label>
              <input
                type="text"
                placeholder="e.g. VCH-202410-001 or 2877"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            {/* Rule 5: Partial Payment Support */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Amount to Collect (PKR) *
                </label>
                {currentBalance !== null && currentBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => setPaymentAmount(currentBalance)}
                    className="text-[11px] text-emerald-700 font-semibold hover:underline cursor-pointer"
                  >
                    Pay Full Balance ({formatCurrency(currentBalance)})
                  </button>
                )}
              </div>
              <input
                type="number"
                min="1"
                max={currentBalance !== null && currentBalance > 0 ? currentBalance : undefined}
                placeholder="Enter amount (supports partial payment)"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value === "" ? "" : Number(e.target.value))}
                className="w-full text-sm font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
              <p className="text-[10px] text-slate-500 mt-1">
                {currentBalance && paymentAmount && Number(paymentAmount) < currentBalance ? (
                  <span className="text-amber-700 font-semibold">
                    ⚠ Partial payment: Remaining {formatCurrency(currentBalance - Number(paymentAmount))} will be carried forward automatically.
                  </span>
                ) : (
                  "Full payment will mark the voucher as Paid with zero remaining balance."
                )}
              </p>
            </div>

            {/* Rule 6: Staff Attribution & Payment Method */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Recorded By (Staff Attribution) *
                </label>
                <select
                  value={selectedStaff?.id}
                  onChange={(e) => {
                    const found = STAFF_MEMBERS.find((s) => s.id === e.target.value);
                    if (found) setSelectedStaff(found);
                  }}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-medium"
                  required
                >
                  {STAFF_MEMBERS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                >
                  <option value="Cash">Cash at Counter</option>
                  <option value="Bank">Bank Deposit / Pay Order</option>
                  <option value="Online">Online Transfer</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Optional Notes
              </label>
              <input
                type="text"
                placeholder="Any special remarks or receipt note..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
              />
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                {errorMsg}
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading && <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />}
                Confirm Payment & Issue Receipt
              </button>
            </div>
          </form>
        ) : (
          /* Receipt confirmation slip */
          <div className="pt-4 space-y-4">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-1">
              <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto text-lg font-bold">
                ✓
              </div>
              <h4 className="font-bold text-sm text-emerald-900">Payment Collected Successfully!</h4>
              <p className="text-xs text-emerald-700">{response.message}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Official Receipt No:</span>
                <span className="font-mono font-bold text-emerald-800 text-sm">{response.receipt_no}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Voucher Reference:</span>
                <span className="font-mono font-bold text-slate-900">{response.voucher?.voucher_no}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Student:</span>
                <span className="font-bold text-slate-900">
                  {response.voucher?.student_name} ({response.voucher?.gr_number})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Received:</span>
                <span className="font-bold text-emerald-700 text-sm font-mono">
                  {formatCurrency(response.amount_paid)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Status:</span>
                <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                  response.payment_status === "Paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                }`}>
                  {response.payment_status}
                </span>
              </div>
              {response.balance_remaining !== undefined && response.balance_remaining > 0 ? (
                <div className="flex justify-between text-rose-700 font-semibold">
                  <span>Balance Remaining (Carried Forward):</span>
                  <span className="font-mono">{formatCurrency(response.balance_remaining)}</span>
                </div>
              ) : null}
              <div className="flex justify-between pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                <span>Recorded By: <strong>{response.recorded_by_name || selectedStaff?.name}</strong></span>
                <span>Date & Time: <strong>{response.payment_date} {response.payment_time}</strong></span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setResponse(null);
                  setSearchTerm("");
                  setPaymentAmount("");
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Collect Another
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
