"use client";

import React, { useState } from "react";
import type { FeeVoucherRecord, CollectFeeResponse } from "../../types/voucher";
import { collectFeeApi } from "../../services/api/voucherApi";
import { formatCurrency } from "../../utils/formatters";

interface FeeCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialVoucher?: FeeVoucherRecord | null;
}

export const FeeCollectionModal: React.FC<FeeCollectionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialVoucher,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>(initialVoucher?.voucher_no || "");
  const [operatorId, setOperatorId] = useState<string>("OPERATOR-01");
  const [loading, setLoading] = useState<boolean>(false);
  const [response, setResponse] = useState<CollectFeeResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  if (!isOpen) return null;

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      setErrorMsg("Please enter a Voucher Number or Student GR Number.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setResponse(null);

    const res = await collectFeeApi({
      voucher_no: searchTerm.trim().startsWith("VCH-") ? searchTerm.trim() : undefined,
      gr_number: !searchTerm.trim().startsWith("VCH-") ? searchTerm.trim() : undefined,
      operatorId,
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">Fee Collection & Receipt Desk</h3>
            <p className="text-xs text-slate-500">Step 5: Process payment and issue digital receipt</p>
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
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Voucher Number or Student GR Number
              </label>
              <input
                type="text"
                placeholder="e.g. VCH-202410-001 or GR-101"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Operator / Cashier ID
                </label>
                <input
                  type="text"
                  value={operatorId}
                  onChange={(e) => setOperatorId(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Posting Date
                </label>
                <input
                  type="text"
                  disabled
                  value={new Date().toLocaleDateString("en-GB")}
                  className="w-full text-xs bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-slate-600 cursor-not-allowed"
                />
              </div>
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
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading && <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />}
                Confirm Payment & Issue Receipt
              </button>
            </div>
          </form>
        ) : (
          /* Receipt confirmation slip */
          <div className="pt-4 space-y-4">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-1">
              <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto text-lg font-bold">
                ✓
              </div>
              <h4 className="font-bold text-sm text-emerald-900">Payment Collected Successfully!</h4>
              <p className="text-xs text-emerald-700">{response.message}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Digital Receipt No:</span>
                <span className="font-mono font-bold text-slate-900">{response.receipt_no}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Voucher No:</span>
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
                <span className="font-bold text-emerald-700 text-sm">
                  {formatCurrency(response.amount_paid)}
                </span>
              </div>
              {response.late_fee_applied ? (
                <div className="flex justify-between text-amber-700 text-[11px]">
                  <span>Late Fee Surcharge Included:</span>
                  <span>{formatCurrency(response.late_fee_applied)}</span>
                </div>
              ) : null}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setResponse(null);
                  setSearchTerm("");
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
