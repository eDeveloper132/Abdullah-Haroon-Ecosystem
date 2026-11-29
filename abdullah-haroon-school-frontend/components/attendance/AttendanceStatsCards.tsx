"use client";

import React from "react";
import type { AttendanceDailySummary } from "../../types/attendance";

interface AttendanceStatsCardsProps {
  date: string;
  onDateChange: (d: string) => void;
  summary: AttendanceDailySummary;
  onMarkAllPresent: () => void;
  onOpenMonthlyModal: () => void;
  onOpenExcelUpload?: () => void;
  isSaving: boolean;
}

export const AttendanceStatsCards: React.FC<AttendanceStatsCardsProps> = ({
  date,
  onDateChange,
  summary,
  onMarkAllPresent,
  onOpenMonthlyModal,
  onOpenExcelUpload,
  isSaving,
}) => {
  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-indigo-900 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-indigo-700/60 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-32 -mb-16 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold tracking-wide uppercase">
                Faculty Attendance Desk
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold tracking-wide">
                Daily Verification
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white">
              Teacher Attendance & Daily Roll Call
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Record daily teacher check-in timestamps, status (Present, Absent, Late, Leave, Half-Day),
              and generate monthly attendance summaries for payroll verification.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {/* Date Input */}
            <div className="flex items-center bg-white/10 border border-white/20 rounded-2xl px-3 py-1.5">
              <span className="text-[11px] text-slate-300 mr-2 font-semibold">Date:</span>
              <input
                type="date"
                value={date}
                onChange={(e) => onDateChange(e.target.value)}
                className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer"
              />
            </div>

            <button
              onClick={onMarkAllPresent}
              disabled={isSaving}
              className="px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
              <span>Mark All Present</span>
            </button>

            {onOpenExcelUpload && (
              <button
                onClick={onOpenExcelUpload}
                className="px-3.5 py-2.5 rounded-2xl bg-white/20 hover:bg-white/30 active:scale-95 text-white font-bold text-xs shadow-md border border-white/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                title="Upload teacher attendance from Excel file"
              >
                <svg className="w-4 h-4 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>Upload Excel</span>
              </button>
            )}

            <button
              onClick={onOpenMonthlyModal}
              className="px-3.5 py-2.5 rounded-2xl bg-white hover:bg-slate-100 active:scale-95 text-slate-900 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Monthly Summary</span>
            </button>
          </div>
        </div>
      </div>

      {/* Daily Metrics Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {/* Total Active */}
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            Active Teachers
          </span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
            {summary.totalActiveTeachers}
          </div>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Total on roster</span>
        </div>

        {/* Present */}
        <div className="bg-white p-3.5 rounded-2xl border border-emerald-200 shadow-2xs bg-emerald-50/30">
          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
            Present
          </span>
          <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
            {summary.presentCount}
          </div>
          <span className="text-[10px] text-emerald-600 mt-0.5 block">Attending campus</span>
        </div>

        {/* Absent */}
        <div className="bg-white p-3.5 rounded-2xl border border-red-200 shadow-2xs bg-red-50/30">
          <span className="text-[10px] font-bold text-red-800 uppercase tracking-wider block">
            Absent
          </span>
          <div className="text-xl sm:text-2xl font-black text-red-700 mt-1">
            {summary.absentCount}
          </div>
          <span className="text-[10px] text-red-600 mt-0.5 block">Unexcused absence</span>
        </div>

        {/* Late */}
        <div className="bg-white p-3.5 rounded-2xl border border-amber-200 shadow-2xs bg-amber-50/30">
          <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
            Late Arrival
          </span>
          <div className="text-xl sm:text-2xl font-black text-amber-700 mt-1">
            {summary.lateCount}
          </div>
          <span className="text-[10px] text-amber-600 mt-0.5 block">After check-in time</span>
        </div>

        {/* Leave */}
        <div className="bg-white p-3.5 rounded-2xl border border-purple-200 shadow-2xs bg-purple-50/30">
          <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider block">
            Approved Leave
          </span>
          <div className="text-xl sm:text-2xl font-black text-purple-700 mt-1">
            {summary.leaveCount}
          </div>
          <span className="text-[10px] text-purple-600 mt-0.5 block">Sanctioned absence</span>
        </div>

        {/* Half-Day */}
        <div className="bg-white p-3.5 rounded-2xl border border-blue-200 shadow-2xs bg-blue-50/30">
          <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">
            Half-Day
          </span>
          <div className="text-xl sm:text-2xl font-black text-blue-700 mt-1">
            {summary.halfDayCount}
          </div>
          <span className="text-[10px] text-blue-600 mt-0.5 block">Partial shift</span>
        </div>
      </div>
    </div>
  );
};
