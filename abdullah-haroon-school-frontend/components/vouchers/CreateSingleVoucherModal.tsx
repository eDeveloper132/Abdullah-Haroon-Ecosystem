"use client";

import React, { useEffect, useRef, useState } from "react";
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
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setGrNumber("");
      setBillingMonth(defaultMonth);
      setDueDate("");
      setNotes("");
      setError("");
    }
  }, [isOpen, defaultMonth]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!grNumber.trim()) {
      setError("GR Number is required.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setError("");

    try {
      const res = await createSingleVoucherApi({
        gr_number: grNumber.trim(),
        billing_month: billingMonth,
        due_date: dueDate || undefined,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setError(res.message || "Failed to create voucher.");
      }
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs"
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto border border-slate-200">
        <div className="px-4 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Issue Single Fee Voucher</h3>
            <p className="text-xs text-slate-400">
              Generate individual monthly voucher for a student
            </p>
          </div>
          <button
            type="button"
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
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Student GR Number *
            </label>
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
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Billing Month *
              </label>
              <input
                type="month"
                required
                value={billingMonth}
                onChange={(e) => setBillingMonth(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600">
              <strong className="text-slate-800 block mb-0.5">
                Standardized Fee &amp; No-Discount Policy
              </strong>
              Monthly tuition fee is automatically locked from the student&apos;s official record / class fee structure, and any unpaid arrears are carried forward automatically.
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Mid-session admission..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? "Generating..." : "Issue Voucher"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
