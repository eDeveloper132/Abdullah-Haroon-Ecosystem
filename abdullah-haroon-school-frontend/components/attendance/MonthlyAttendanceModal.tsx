"use client";

import React, { useState, useEffect } from "react";
import type { TeacherMonthlyAttendanceSummary } from "../../types/attendance";
import { getMonthlyAttendanceSummaryApi } from "../../services/api/attendanceApi";

interface MonthlyAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMonth: string;
}

export const MonthlyAttendanceModal: React.FC<MonthlyAttendanceModalProps> = ({
  isOpen,
  onClose,
  defaultMonth,
}) => {
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth.substring(0, 7));
  const [summaries, setSummaries] = useState<TeacherMonthlyAttendanceSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQ, setSearchQ] = useState("");

  useEffect(() => {
    if (isOpen) {
      loadMonthly(selectedMonth);
    }
  }, [isOpen, selectedMonth]);

  const loadMonthly = async (m: string) => {
    setIsLoading(true);
    try {
      const res = await getMonthlyAttendanceSummaryApi(m);
      if (res.success) {
        setSummaries(res.teachersSummary || []);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const filtered = summaries.filter(
    (s) =>
      s.teacher_name.toLowerCase().includes(searchQ.toLowerCase()) ||
      s.teacher_id.toLowerCase().includes(searchQ.toLowerCase())
  );

  const handleExportCsv = () => {
    if (summaries.length === 0) {
      alert("No attendance records to export.");
      return;
    }

    const headers = [
      "Teacher ID",
      "Teacher Name",
      "Designation",
      "Days Marked",
      "Present",
      "Absent",
      "Late",
      "Leave",
      "Half-Day",
      "Attendance %",
    ];

    const rows = summaries.map((s) => {
      const pct = s.totalDaysMarked > 0 ? ((s.present / s.totalDaysMarked) * 100).toFixed(1) : "0";
      return [
        `"${s.teacher_id}"`,
        `"${s.teacher_name.replace(/"/g, '""')}"`,
        `"${s.designation}"`,
        s.totalDaysMarked,
        s.present,
        s.absent,
        s.late,
        s.leave,
        s.halfDay,
        `"${pct}%"`,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Monthly_Attendance_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight text-white leading-tight">
                Monthly Attendance Summary & Audit
              </h3>
              <p className="text-[11px] text-slate-400">
                Aggregated roll call counts for month: {selectedMonth}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Controls Bar */}
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase mr-2">Month:</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 cursor-pointer"
              />
            </div>

            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search faculty..."
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <button
            onClick={handleExportCsv}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-bold text-xs text-slate-700 flex items-center gap-1.5 cursor-pointer self-end sm:self-auto"
          >
            <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>Export CSV</span>
          </button>
        </div>

        {/* Modal Table Content */}
        <div className="p-4 sm:p-5 overflow-y-auto max-h-[60vh]">
          {isLoading ? (
            <div className="py-12 text-center space-y-3">
              <div className="inline-block w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-500 font-medium">Aggregating attendance summary...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              No attendance records found for {selectedMonth}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] border-b border-slate-200">
                    <th className="py-2.5 px-3">Teacher</th>
                    <th className="py-2.5 px-3 text-center">Days Marked</th>
                    <th className="py-2.5 px-3 text-center text-emerald-700">Present</th>
                    <th className="py-2.5 px-3 text-center text-red-700">Absent</th>
                    <th className="py-2.5 px-3 text-center text-amber-700">Late</th>
                    <th className="py-2.5 px-3 text-center text-purple-700">Leave</th>
                    <th className="py-2.5 px-3 text-center text-blue-700">Half-Day</th>
                    <th className="py-2.5 px-3 text-right">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((s) => {
                    const pct = s.totalDaysMarked > 0 ? Math.round((s.present / s.totalDaysMarked) * 100) : 0;
                    return (
                      <tr key={s.teacher_id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          <div>{s.teacher_name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {s.teacher_id} • {s.designation}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold">{s.totalDaysMarked}</td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-700">{s.present}</td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-red-700">{s.absent}</td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-amber-700">{s.late}</td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-purple-700">{s.leave}</td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-blue-700">{s.halfDay}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-black">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] ${
                              pct >= 90
                                ? "bg-emerald-100 text-emerald-800"
                                : pct >= 75
                                ? "bg-amber-100 text-amber-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {pct}%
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

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer shadow-xs"
          >
            Close Summary
          </button>
        </div>
      </div>
    </div>
  );
};
