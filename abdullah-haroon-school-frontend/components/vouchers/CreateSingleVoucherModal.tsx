"use client";

import React, { useState } from "react";
import { createSingleVoucherApi } from "../../services/api/voucherApi";

interface CreateSingleVoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMonth: string;
  onSuccess: () => void;
}

export const CreateSingleVoucherModal: React.FC<CreateSingleVoucherModalProps> = ({
  isOpen,
  onClose,
  defaultMonth,
  onSuccess,
}) => {
  const [grNumber, setGrNumber] = useState("");
  const [billingMonth, setBillingMonth] = useState(defaultMonth);
  const [dueDate, setDueDate] = useState("");
  const [baseFee, setBaseFee] = useState<number | undefined>(undefined);
  const [lateFee, setLateFee] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grNumber.trim()) {
      setError("GR Number is required.");
      return;
    }

    setLoading(true);
    setError("");

    const res = await createSingleVoucherApi({
      gr_number: grNumber.trim(),
      billing_month: billingMonth,
      due_date: dueDate || undefined,
      base_fee: baseFee,
      late_fee_amount: lateFee,
      notes: notes.trim() || undefined,
      userId: "ADMIN",
    });

    setLoading(false);

    if (res.success) {
      onSuccess();
      onClose();
    } else {
      setError(res.message || "Failed to create voucher.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto border border-slate-200">
        <div className="px-4 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Issue Single Fee Voucher</h3>
            <p className="text-xs text-slate-400">Generate individual monthly voucher for a student</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg p-1 transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Student GR Number *</label>
            <input
              type="text"
              required
              placeholder="e.g. GR-101"
              value={grNumber}
              onChange={(e) => setGrNumber(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Billing Month *</label>
              <input
                type="month"
                required
                value={billingMonth}
                onChange={(e) => setBillingMonth(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Base Fee Override (PKR)</label>
              <input
                type="number"
                min="0"
                placeholder="Leave blank for class rate"
                value={baseFee ?? ""}
                onChange={(e) =>
                  setBaseFee(e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Late Fee Penalty (PKR)</label>
              <input
                type="number"
                min="0"
                placeholder="Leave blank for class rate"
                value={lateFee ?? ""}
                onChange={(e) =>
                  setLateFee(e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Audit Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Mid-session admission or special circumstance..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? "Issuing..." : "Issue Voucher"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
