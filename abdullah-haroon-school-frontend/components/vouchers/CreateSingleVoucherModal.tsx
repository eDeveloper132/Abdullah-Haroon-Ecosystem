"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  createSingleVoucherApi,
  getStudentPendingMonthsApi,
} from "../../services/api/voucherApi";
import type {
  StudentPendingMonthsResponse,
  VoucherMode,
} from "../../types/voucher";
import { formatCurrency } from "../../utils/formatters";

interface CreateSingleVoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMonth: string;
  onSuccess: () => void;
}

function formatMonthLabel(ym: string): string {
  const parts = ym.split("-");
  if (parts.length !== 2) return ym;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11) return ym;
  return new Date(Date.UTC(year, monthIdx, 1)).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const CreateSingleVoucherModal: React.FC<CreateSingleVoucherModalProps> = ({
  isOpen,
  onClose,
  defaultMonth,
  onSuccess,
}) => {
  const [grNumber, setGrNumber] = useState("");
  const [billingMonth, setBillingMonth] = useState(defaultMonth);
  const [voucherMode, setVoucherMode] = useState<VoucherMode>("month_only");
  const [selectedPendingMonths, setSelectedPendingMonths] = useState<string[]>([]);
  const [extraMonthInput, setExtraMonthInput] = useState("");
  const [pendingInfo, setPendingInfo] = useState<StudentPendingMonthsResponse | null>(null);
  const [loadingPending, setLoadingPending] = useState(false);

  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setGrNumber("");
      setBillingMonth(defaultMonth);
      setVoucherMode("month_only");
      setSelectedPendingMonths([]);
      setExtraMonthInput("");
      setPendingInfo(null);
      setDueDate("");
      setNotes("");
      setError("");
    }
  }, [isOpen, defaultMonth]);

  if (!isOpen) return null;

  const handleFetchPending = async (targetGr?: string) => {
    const gr = (targetGr ?? grNumber).trim();
    if (!gr) {
      setError("Enter a GR Number first to check pending months.");
      return;
    }
    setLoadingPending(true);
    setError("");
    try {
      const res = await getStudentPendingMonthsApi(gr);
      if (!res.success || !res.student) {
        setPendingInfo(null);
        setError(res.message || "Student not found.");
        return;
      }
      setPendingInfo(res);
      const priorUnpaid = (res.unpaidVouchers || [])
        .map((v) => v.billing_month)
        .filter((m) => m < billingMonth);
      setSelectedPendingMonths(Array.from(new Set(priorUnpaid)).sort());
    } finally {
      setLoadingPending(false);
    }
  };

  const handleTogglePendingMonth = (month: string) => {
    setSelectedPendingMonths((prev) =>
      prev.includes(month)
        ? prev.filter((m) => m !== month)
        : [...prev, month].sort()
    );
  };

  const handleAddExtraMonth = () => {
    const m = extraMonthInput.trim();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) {
      setError("Pick a valid prior month (YYYY-MM).");
      return;
    }
    if (m >= billingMonth) {
      setError(`Additional pending month (${m}) must be earlier than the primary billing month (${billingMonth}).`);
      return;
    }
    if (pendingInfo?.paidOrExemptMonths?.includes(m)) {
      setError(`Month ${formatMonthLabel(m)} (${m}) is already Paid or Exempt.`);
      return;
    }
    const existingVoucherForMonth = pendingInfo?.unpaidVouchers?.find(
      (v) => v.billing_month === m
    );
    if (!existingVoucherForMonth && pendingInfo?.coveredUnpaidMonths?.includes(m)) {
      const owner = pendingInfo?.unpaidVouchers?.find((v) =>
        v.included_months?.includes(m)
      );
      setError(
        `Month ${formatMonthLabel(m)} (${m}) is already included inside existing unpaid Gross voucher ${owner?.voucher_no || ""} (${owner?.billing_month || ""}). Select that voucher instead to prevent double-billing.`
      );
      return;
    }
    setError("");
    setSelectedPendingMonths((prev) =>
      prev.includes(m) ? prev : [...prev, m].sort()
    );
    setExtraMonthInput("");
  };

  const computedGrossPreview = (() => {
    if (!pendingInfo?.student) return null;
    const base = pendingInfo.student.monthly_fee || 0;
    if (voucherMode === "month_only") {
      return { base, arrears: 0, total: base, monthsCount: 1 };
    }
    const unpaidByMonth = new Map(
      (pendingInfo.unpaidVouchers || []).map((v) => [v.billing_month, v.balance_remaining])
    );
    const validPriors = selectedPendingMonths.filter((m) => m < billingMonth);
    let arrears = 0;
    for (const m of validPriors) {
      arrears += unpaidByMonth.has(m) ? unpaidByMonth.get(m)! : base;
    }
    return {
      base,
      arrears,
      total: base + arrears,
      monthsCount: 1 + validPriors.length,
    };
  })();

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
      const priorMonths = selectedPendingMonths.filter((m) => m < billingMonth);
      const res = await createSingleVoucherApi({
        gr_number: grNumber.trim(),
        billing_month: billingMonth,
        voucher_mode: voucherMode,
        ...(voucherMode === "gross" && priorMonths.length > 0
          ? { pending_months: [...priorMonths, billingMonth] }
          : {}),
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
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-slate-200">
        <div className="px-4 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Issue Single Fee Voucher</h3>
            <p className="text-xs text-slate-400">
              Generate for a specified month only or consolidate pending months into a gross voucher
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
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          {/* Voucher Billing Mode Switcher */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Voucher Generation Mode *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVoucherMode("month_only")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  voucherMode === "month_only"
                    ? "bg-blue-50 border-blue-500 ring-2 ring-blue-500/20"
                    : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <div className="text-xs font-bold text-slate-900">Specified Month Only</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Bill only the chosen month (Rs. 0 prior arrears)
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setVoucherMode("gross");
                  if (grNumber.trim() && !pendingInfo) {
                    handleFetchPending(grNumber);
                  }
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  voucherMode === "gross"
                    ? "bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20"
                    : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <div className="text-xs font-bold text-slate-900">Gross (All Pending)</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Combine selected pending months (e.g. Oct + Nov + Dec)
                </div>
              </button>
            </div>
          </div>

          {/* GR Number + Check Pending Button */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Student GR Number *
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="e.g. 1045 or GR-101"
                value={grNumber}
                onChange={(e) => {
                  setGrNumber(e.target.value);
                  setPendingInfo(null);
                }}
                className="flex-1 text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono"
              />
              <button
                type="button"
                onClick={() => handleFetchPending()}
                disabled={loadingPending || !grNumber.trim()}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shrink-0"
              >
                {loadingPending ? "Checking..." : "Check Pending"}
              </button>
            </div>
          </div>

          {/* Student Summary Banner (when loaded) */}
          {pendingInfo?.student && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900">
                  {pendingInfo.student.student_name}{" "}
                  <span className="text-slate-500 font-normal">({pendingInfo.student.class_name})</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Official Locked Monthly Fee:{" "}
                  <strong className="font-mono text-emerald-700">
                    {pendingInfo.student.isOrphanage
                      ? "PKR 0 (Orphanage Exempt)"
                      : formatCurrency(pendingInfo.student.monthly_fee)}
                  </strong>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  pendingInfo.student.isOrphanage
                    ? "bg-purple-100 text-purple-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {pendingInfo.student.isOrphanage ? "Fee Exempt" : pendingInfo.student.status}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {voucherMode === "gross" ? "Primary / Latest Billing Month *" : "Specified Billing Month *"}
              </label>
              <input
                type="month"
                required
                value={billingMonth}
                onChange={(e) => {
                  const nextMonth = e.target.value;
                  setBillingMonth(nextMonth);
                  setSelectedPendingMonths((prev) => prev.filter((m) => m < nextMonth));
                }}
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
          </div>

          {/* Gross Mode: Pending Months Selector & Unbilled Month Adder */}
          {voucherMode === "gross" && (
            <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3">
              <div>
                <div className="text-xs font-bold text-emerald-950">
                  Pending Prior Months Included in Gross Voucher
                </div>
                <p className="text-[11px] text-emerald-800/80 mt-0.5">
                  Existing unpaid prior vouchers are included automatically. You can also add earlier unbilled pending months (e.g. Oct, Nov before Dec).
                </p>
              </div>

              {/* Existing Unpaid Vouchers Checkboxes */}
              {pendingInfo?.unpaidVouchers &&
                pendingInfo.unpaidVouchers.filter((v) => v.billing_month < billingMonth).length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                      Existing Unpaid Prior Vouchers
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {pendingInfo.unpaidVouchers
                        .filter((v) => v.billing_month < billingMonth)
                        .map((v) => {
                          const checked = selectedPendingMonths.includes(v.billing_month);
                          return (
                            <label
                              key={v.voucher_no}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                                checked
                                  ? "bg-emerald-600 text-white border-emerald-700"
                                  : "bg-white text-slate-700 border-slate-300"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleTogglePendingMonth(v.billing_month)}
                                className="sr-only"
                              />
                              <span>
                                {formatMonthLabel(v.billing_month)}
                                {v.included_months && v.included_months.length > 1
                                  ? ` [${v.included_months.length}m]`
                                  : ""}{" "}
                                ({formatCurrency(v.balance_remaining)})
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                )}

              {/* Add Additional Unbilled Pending Month */}
              <div className="flex items-center gap-2">
                <input
                  type="month"
                  value={extraMonthInput}
                  onChange={(e) => setExtraMonthInput(e.target.value)}
                  className="flex-1 text-xs px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-slate-800"
                />
                <button
                  type="button"
                  onClick={handleAddExtraMonth}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-bold cursor-pointer shrink-0"
                >
                  + Add Pending Month
                </button>
              </div>

              {/* Selected Pending Months Chips */}
              {selectedPendingMonths.filter((m) => m < billingMonth).length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Months Covered:</span>
                  {selectedPendingMonths
                    .filter((m) => m < billingMonth)
                    .map((m) => (
                      <span
                        key={m}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-emerald-300 text-[11px] font-semibold text-emerald-900"
                      >
                        {formatMonthLabel(m)}
                        <button
                          type="button"
                          onClick={() => handleTogglePendingMonth(m)}
                          className="text-rose-500 hover:text-rose-700 font-bold cursor-pointer ml-0.5"
                          title="Remove month"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-900 text-white text-[11px] font-bold">
                    {formatMonthLabel(billingMonth)} (Primary)
                  </span>
                </div>
              )}

              {/* Live Gross Preview */}
              {computedGrossPreview && (
                <div className="pt-2 border-t border-emerald-200 flex items-center justify-between text-xs">
                  <span className="text-emerald-900 font-semibold">
                    Gross Total ({computedGrossPreview.monthsCount} month{computedGrossPreview.monthsCount > 1 ? "s" : ""}):
                  </span>
                  <span className="font-mono font-black text-emerald-800 text-sm">
                    {formatCurrency(computedGrossPreview.total)}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600">
            <strong className="text-slate-800 block mb-0.5">
              Standardized Fee &amp; No-Discount Policy
            </strong>
            {voucherMode === "month_only"
              ? "Monthly tuition fee is automatically locked from the student's official record / class fee structure. Prior unpaid months are excluded on this Month-Only voucher."
              : "Every included month is billed at the student's official locked monthly fee (or exact unpaid voucher balance). Zero manual discounts permitted."}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              placeholder={
                voucherMode === "gross"
                  ? "e.g. Consolidated pending fees for Oct, Nov, and Dec..."
                  : "e.g. Specified month fee voucher..."
              }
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
              {loading
                ? "Generating..."
                : voucherMode === "month_only"
                ? "Issue Month-Only Voucher"
                : "Issue Gross Voucher"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
