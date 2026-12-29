"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../../components/common/AuthProvider";
import { StudentLedgerModal } from "../../components/students/StudentLedgerModal";
import { getFeeStructuresApi } from "../../services/api/feeApi";
import type { FeeStructureRecord } from "../../types/fee";

export default function StudentPortalPage() {
  const { user, loading: authLoading } = useAuth();
  const isAdminPreview = user?.role === "admin";
  const boundGr = user?.gr_number?.trim() || null;

  const [adminGrInput, setAdminGrInput] = useState("");
  const [ledgerGr, setLedgerGr] = useState<string | null>(null);
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);

  const [fees, setFees] = useState<FeeStructureRecord[]>([]);
  const [feesLoading, setFeesLoading] = useState(true);

  useEffect(() => {
    const loadFees = async () => {
      setFeesLoading(true);
      try {
        const res = await getFeeStructuresApi({ page: 1, limit: 50 });
        if (res.success && Array.isArray(res.data)) {
          setFees(res.data);
        }
      } catch (err) {
        console.error("Failed to load fee schedule:", err);
      } finally {
        setFeesLoading(false);
      }
    };
    loadFees();
  }, []);

  const handleOpenBoundLedger = () => {
    if (!boundGr) return;
    setLedgerGr(boundGr);
    setIsLedgerOpen(true);
  };

  const handleAdminLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = adminGrInput.trim();
    if (!cleaned) return;
    setLedgerGr(cleaned);
    setIsLedgerOpen(true);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Welcome Hero */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 -mt-12 -mr-12 w-72 h-72 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Student Self-Service Portal
            </span>
            {boundGr && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-white/15 text-white border border-white/25">
                Linked GR #{boundGr}
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Welcome{user?.name ? `, ${user.name}` : ""}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl leading-relaxed">
            Check your official monthly fee statement, billed vouchers, payment history, and Lady Nusrat Haroon School class tuition schedule.
          </p>
        </div>
      </div>

      {/* Fee Statement Card (Strictly Bound to Account GR Number for Students) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            My Fee Statement &amp; Voucher History
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAdminPreview
              ? "Administrator preview mode: look up any student's fee ledger by GR Number."
              : "Your fee ledger is securely locked to your assigned school GR Number."}
          </p>
        </div>

        {authLoading ? (
          <div className="py-4 text-xs text-slate-400">Loading your student profile...</div>
        ) : isAdminPreview ? (
          <form onSubmit={handleAdminLookup} className="flex flex-col sm:flex-row gap-3 max-w-xl">
            <input
              type="text"
              value={adminGrInput}
              onChange={(e) => setAdminGrInput(e.target.value)}
              placeholder="Enter GR Number to preview (Admin only)..."
              required
              className="flex-1 text-sm bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold uppercase tracking-wider shadow-md transition-all cursor-pointer active:scale-95 shrink-0"
            >
              Preview Ledger
            </button>
          </form>
        ) : boundGr ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 max-w-xl">
            <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Assigned GR Number
              </span>
              <span className="text-sm font-mono font-black text-slate-900">
                {boundGr}
              </span>
            </div>
            <button
              type="button"
              onClick={handleOpenBoundLedger}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold uppercase tracking-wider shadow-md transition-all cursor-pointer active:scale-95 shrink-0"
            >
              View My Fee Statement
            </button>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
            <p className="font-bold">Student GR Number Not Linked Yet</p>
            <p className="mt-1 text-amber-800">
              For student privacy, each student account must be linked to exactly one official GR Number by the school administrator before viewing fee statements. Please contact the Lady Nusrat Haroon School administration office to bind your GR Number.
            </p>
          </div>
        )}
      </div>

      {/* Official Class Fee Schedule (Read-Only) */}
      <div id="fee-schedule" className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Official Class Fee Schedule
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Standard monthly tuition, admission fee, due dates, and late fee rules across classes.
            </p>
          </div>
          <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-600 self-start sm:self-auto">
            Read-Only Reference
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Class</th>
                <th className="py-3 px-4 text-right">Monthly Tuition</th>
                <th className="py-3 px-4 text-right">Admission Fee</th>
                <th className="py-3 px-4 text-center">Due Day</th>
                <th className="py-3 px-4 text-right">Late Fine</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {feesLoading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Loading official fee schedule...
                  </td>
                </tr>
              ) : fees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No class fee structures configured yet.
                  </td>
                </tr>
              ) : (
                fees.map((f) => (
                  <tr key={f._id || f.class_name} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-bold text-slate-900">{f.class_name}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                      PKR {(f.monthly_tuition_fee || 0).toLocaleString("en-PK")}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700">
                      PKR {(f.admission_fee || 0).toLocaleString("en-PK")}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-slate-600">
                      {f.due_day_of_month || 10}th of month
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-rose-700">
                      PKR {(f.late_fee_amount || 0).toLocaleString("en-PK")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Fee Ledger Modal */}
      <StudentLedgerModal
        isOpen={isLedgerOpen}
        onClose={() => setIsLedgerOpen(false)}
        grNumber={ledgerGr}
      />
    </main>
  );
}
