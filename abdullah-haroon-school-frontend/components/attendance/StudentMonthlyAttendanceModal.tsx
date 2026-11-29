"use client";

import React, { useState, useEffect } from "react";
import type { StudentMonthlyAttendanceSummary } from "../../types/attendance";
import { getStudentMonthlyAttendanceApi } from "../../services/api/attendanceApi";

interface StudentMonthlyAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMonth: string;
  defaultClass?: string;
}

const CLASS_OPTIONS = [
  "All",
  "Nursery",
  "Prep",
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
];

export const StudentMonthlyAttendanceModal: React.FC<StudentMonthlyAttendanceModalProps> = ({
  isOpen,
  onClose,
  defaultMonth,
  defaultClass = "All",
}) => {
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth.substring(0, 7));
  const [selectedClass, setSelectedClass] = useState(defaultClass);
  const [summaries, setSummaries] = useState<StudentMonthlyAttendanceSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQ, setSearchQ] = useState("");

  useEffect(() => {
    if (isOpen) {
      loadMonthly(selectedMonth, selectedClass);
    }
  }, [isOpen, selectedMonth, selectedClass]);

  const loadMonthly = async (m: string, c: string) => {
    setIsLoading(true);
    try {
      const res = await getStudentMonthlyAttendanceApi(m, c === "All" ? undefined : c);
      if (res.success) {
        setSummaries(res.studentsSummary || []);
      } else {
        setSummaries([]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const filtered = summaries.filter(
    (s) =>
      s.student_name.toLowerCase().includes(searchQ.toLowerCase()) ||
      s.gr_number.toLowerCase().includes(searchQ.toLowerCase()) ||
      s.class_name.toLowerCase().includes(searchQ.toLowerCase())
  );

  const handleExportCsv = () => {
    if (summaries.length === 0) {
      alert("No attendance records to export.");
      return;
    }

    const headers = [
      "GR Number",
      "Student Name",
      "Class",
      "Section",
      "Total Marked Days",
      "Present",
      "Absent",
      "Leave",
      "Late",
      "Attendance %",
    ];

    const rows = summaries.map((s) => {
      const pct = s.totalDaysMarked > 0 ? ((s.present / s.totalDaysMarked) * 100).toFixed(1) : "0.0";
      return [
        `"${s.gr_number}"`,
        `"${s.student_name}"`,
        `"${s.class_name}"`,
        `"${s.section || ""}"`,
        s.totalDaysMarked,
        s.present,
        s.absent,
        s.leave,
        s.late,
        `"${pct}%"`,
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Student_Attendance_Summary_${selectedMonth}_${selectedClass}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-100">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-600 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">Student Monthly Attendance Summary</h2>
              <p className="text-xs text-slate-500">Aggregate roll call history for official reporting</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Filters Bar */}
        <div className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Month Picker */}
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <span className="text-[11px] text-slate-500 mr-2 font-semibold">Month:</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-slate-800 font-bold text-xs focus:outline-none cursor-pointer"
              />
            </div>

            {/* Class Dropdown */}
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <span className="text-[11px] text-slate-500 mr-2 font-semibold">Class:</span>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="bg-transparent text-slate-800 font-bold text-xs focus:outline-none cursor-pointer"
              >
                {CLASS_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Search GR # or name..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-teal-500 flex-1 sm:w-56"
            />

            <button
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <svg className="w-3.5 h-3.5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Content Table */}
        <div className="p-4 overflow-y-auto flex-1">
          {isLoading ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-500">Loading student attendance summary...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-1">
              <p className="text-sm font-bold text-slate-600">No attendance records found for this period</p>
              <p className="text-xs">Try selecting a different month or class</p>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">GR #</th>
                      <th className="py-2.5 px-3">Student Name</th>
                      <th className="py-2.5 px-3">Class</th>
                      <th className="py-2.5 px-2 text-center">Marked</th>
                      <th className="py-2.5 px-2 text-center text-emerald-700">Present</th>
                      <th className="py-2.5 px-2 text-center text-rose-700">Absent</th>
                      <th className="py-2.5 px-2 text-center text-purple-700">Leave</th>
                      <th className="py-2.5 px-2 text-center text-amber-700">Late</th>
                      <th className="py-2.5 px-3 text-right">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filtered.map((s) => {
                      const pct = s.totalDaysMarked > 0 ? (s.present / s.totalDaysMarked) * 100 : 0;
                      return (
                        <tr key={s.gr_number} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-mono font-bold text-slate-800">{s.gr_number}</td>
                          <td className="py-2 px-3 font-semibold text-slate-900">{s.student_name}</td>
                          <td className="py-2 px-3 text-slate-600">
                            {s.class_name} {s.section ? `(${s.section})` : ""}
                          </td>
                          <td className="py-2 px-2 text-center font-bold text-slate-700">{s.totalDaysMarked}</td>
                          <td className="py-2 px-2 text-center font-bold text-emerald-600">{s.present}</td>
                          <td className="py-2 px-2 text-center font-bold text-rose-600">{s.absent}</td>
                          <td className="py-2 px-2 text-center font-bold text-purple-600">{s.leave}</td>
                          <td className="py-2 px-2 text-center font-bold text-amber-600">{s.late}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold">
                            <span
                              className={`px-2 py-0.5 rounded ${
                                pct >= 80
                                  ? "bg-emerald-100 text-emerald-800"
                                  : pct >= 60
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {pct.toFixed(0)}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
          <span className="text-xs text-slate-500">{filtered.length} students summarized</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
