"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../components/common/AuthProvider";
import { StudentLedgerModal } from "../../components/students/StudentLedgerModal";
import { Voucher3PartStrip } from "../../components/vouchers/Voucher3PartStrip";
import { getFeeStructuresApi } from "../../services/api/feeApi";
import { getStudentLedgerApi } from "../../services/api/studentApi";
import { getKarachiMonthString } from "../../utils/formatters";
import type { FeeStructureRecord } from "../../types/fee";
import type { FeeVoucherRecord } from "../../types/voucher";

interface AttendanceSummaryRow {
  gr_number: string;
  student_name: string;
  class_name: string;
  totalDaysMarked: number;
  present: number;
  absent: number;
  leave: number;
  late: number;
}

export default function StudentPortalPage() {
  const { user, loading: authLoading } = useAuth();
  const isAdminPreview = user?.role === "admin";
  const boundGr = user?.gr_number?.trim() || null;

  const [adminGrInput, setAdminGrInput] = useState("");
  const [ledgerGr, setLedgerGr] = useState<string | null>(null);
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);

  // Latest voucher print state (strictly from the student's own bound ledger)
  const [latestVoucher, setLatestVoucher] = useState<FeeVoucherRecord | null>(null);
  const [loadingLatestVoucher, setLoadingLatestVoucher] = useState(false);
  const [showVoucherPrint, setShowVoucherPrint] = useState(false);

  // Student monthly attendance summary state (strictly server-bound to req.operator.gr_number)
  const [attendanceMonth, setAttendanceMonth] = useState<string>(getKarachiMonthString());
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummaryRow | null>(null);
  const [attendanceLoading, setAttendanceLoading] = useState(false);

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

  const loadBoundAttendance = useCallback(async (month: string) => {
    if (!boundGr || isAdminPreview) return;
    setAttendanceLoading(true);
    try {
      const res = await fetch(
        `/api/proxy/student-attendance/monthly-summary?month=${encodeURIComponent(month)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && Array.isArray(data.studentsSummary) && data.studentsSummary.length > 0) {
        setAttendanceSummary(data.studentsSummary[0]);
      } else {
        setAttendanceSummary(null);
      }
    } catch {
      setAttendanceSummary(null);
    } finally {
      setAttendanceLoading(false);
    }
  }, [boundGr, isAdminPreview]);

  useEffect(() => {
    if (boundGr && !isAdminPreview) {
      loadBoundAttendance(attendanceMonth);
    }
  }, [boundGr, isAdminPreview, attendanceMonth, loadBoundAttendance]);

  const handleOpenBoundLedger = () => {
    if (!boundGr) return;
    setLedgerGr(boundGr);
    setIsLedgerOpen(true);
  };

  const handleLoadAndPrintLatestVoucher = async () => {
    if (!boundGr) return;
    setLoadingLatestVoucher(true);
    try {
      const res = await getStudentLedgerApi(boundGr);
      const vouchers: FeeVoucherRecord[] = Array.isArray(res.data?.vouchers)
        ? res.data.vouchers
        : [];
      if (vouchers.length === 0) {
        alert("No generated monthly fee voucher is available for your GR Number yet.");
        return;
      }
      // Vouchers are sorted ascending by billing_month; latest is last
      setLatestVoucher(vouchers[vouchers.length - 1] ?? null);
      setShowVoucherPrint(true);
    } finally {
      setLoadingLatestVoucher(false);
    }
  };

  const handleAdminLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = adminGrInput.trim();
    if (!cleaned) return;
    setLedgerGr(cleaned);
    setIsLedgerOpen(true);
  };

  const attendancePct =
    attendanceSummary && attendanceSummary.totalDaysMarked > 0
      ? Math.round(
          ((attendanceSummary.present + attendanceSummary.late) /
            attendanceSummary.totalDaysMarked) *
            100
        )
      : null;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Welcome Hero */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden print:hidden">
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
            Check your official monthly fee statement, print your latest fee voucher, review your monthly attendance, and view the Lady Nusrat Haroon School class tuition schedule.
          </p>
        </div>
      </div>

      {/* Fee Statement Card (Strictly Bound to Account GR Number for Students) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4 print:hidden">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            My Fee Statement &amp; Voucher Print
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAdminPreview
              ? "Administrator preview mode: look up any student's fee ledger by GR Number."
              : "Your fee ledger and printable voucher are securely locked to your assigned school GR Number."}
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
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex-1 max-w-xs bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Assigned GR Number
              </span>
              <span className="text-sm font-mono font-black text-slate-900">
                {boundGr}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleOpenBoundLedger}
                className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold uppercase tracking-wider shadow-md transition-all cursor-pointer active:scale-95"
              >
                View My Fee Statement
              </button>
              <button
                type="button"
                onClick={handleLoadAndPrintLatestVoucher}
                disabled={loadingLatestVoucher}
                className="px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold uppercase tracking-wider shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {loadingLatestVoucher ? "Loading Voucher..." : "Print Latest 3-Part Voucher"}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
            <p className="font-bold">Student GR Number Not Linked Yet</p>
            <p className="mt-1 text-amber-800">
              For student privacy, each student account must be linked to exactly one Active official GR Number by the school administrator before viewing fee statements or attendance. Please contact the Lady Nusrat Haroon School administration office to bind your GR Number.
            </p>
          </div>
        )}
      </div>

      {/* Printable 3-Part Voucher Preview (Strict Bound GR Only) */}
      {showVoucherPrint && latestVoucher && (
        <div className="bg-white rounded-3xl border border-emerald-200 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Official 3-Part Fee Voucher ({latestVoucher.voucher_no} • {latestVoucher.billing_month})
              </h3>
              <p className="text-[11px] text-slate-500">
                Bank Copy, School Copy, and Student Copy — ready to print.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Print Voucher
              </button>
              <button
                type="button"
                onClick={() => setShowVoucherPrint(false)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
          <Voucher3PartStrip voucher={latestVoucher} />
        </div>
      )}

      {/* My Monthly Attendance Summary (Bound Students Only) */}
      {!isAdminPreview && boundGr && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                My Monthly Attendance Summary
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Official daily classroom attendance recorded for GR #{boundGr}.
              </p>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs self-start sm:self-auto">
              <span className="text-[10px] font-bold uppercase text-slate-500">Month:</span>
              <input
                type="month"
                value={attendanceMonth}
                onChange={(e) => setAttendanceMonth(e.target.value)}
                className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer"
              />
            </div>
          </div>

          {attendanceLoading ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Loading monthly attendance summary...
            </div>
          ) : !attendanceSummary ? (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center">
              No attendance records marked for {attendanceMonth} yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                <div className="text-[10px] font-bold uppercase text-emerald-700">Present</div>
                <div className="text-xl font-black font-mono text-emerald-900 mt-1">
                  {attendanceSummary.present}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200">
                <div className="text-[10px] font-bold uppercase text-rose-700">Absent</div>
                <div className="text-xl font-black font-mono text-rose-900 mt-1">
                  {attendanceSummary.absent}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                <div className="text-[10px] font-bold uppercase text-amber-700">Late</div>
                <div className="text-xl font-black font-mono text-amber-900 mt-1">
                  {attendanceSummary.late}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200">
                <div className="text-[10px] font-bold uppercase text-blue-700">Leave</div>
                <div className="text-xl font-black font-mono text-blue-900 mt-1">
                  {attendanceSummary.leave}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900 text-white col-span-2 sm:col-span-1">
                <div className="text-[10px] font-bold uppercase text-slate-300">Attendance Rate</div>
                <div className="text-xl font-black font-mono text-emerald-300 mt-1">
                  {attendancePct !== null ? `${attendancePct}%` : "—"}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Official Class Fee Schedule (Read-Only) */}
      <div id="fee-schedule" className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs print:hidden">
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
