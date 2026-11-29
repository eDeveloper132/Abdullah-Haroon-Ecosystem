"use client";

import React, { useState } from "react";
import type { StudentAttendanceRow, StudentAttendanceStatus } from "../../types/attendance";
import { PaginationControls } from "../common/PaginationControls";
import { MobileTableDrawer } from "../common/MobileTableDrawer";

interface StudentAttendanceSheetProps {
  sheet: StudentAttendanceRow[];
  date: string;
  className: string;
  onUpdateRowStatus: (gr_number: string, status: StudentAttendanceStatus) => void;
  onUpdateRowRemarks: (gr_number: string, remarks: string) => void;
  onSaveAttendance: () => Promise<void>;
  isSaving: boolean;
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (newPage: number) => void;
}

export const StudentAttendanceSheet: React.FC<StudentAttendanceSheetProps> = ({
  sheet,
  date,
  className,
  onUpdateRowStatus,
  onUpdateRowRemarks,
  onSaveAttendance,
  isSaving,
  page,
  totalPages,
  totalItems,
  onPageChange,
}) => {
  const [selectedRow, setSelectedRow] = useState<StudentAttendanceRow | null>(null);

  const statuses: StudentAttendanceStatus[] = ["Present", "Absent", "Leave", "Late"];

  const getStatusButtonClass = (currStatus: StudentAttendanceStatus, targetStatus: StudentAttendanceStatus) => {
    const isSelected = currStatus === targetStatus;
    if (isSelected) {
      switch (targetStatus) {
        case "Present":
          return "bg-emerald-600 text-white font-bold border-emerald-600 shadow-2xs";
        case "Absent":
          return "bg-rose-600 text-white font-bold border-rose-600 shadow-2xs";
        case "Leave":
          return "bg-purple-600 text-white font-bold border-purple-600 shadow-2xs";
        case "Late":
          return "bg-amber-600 text-white font-bold border-amber-600 shadow-2xs";
      }
    }
    return "bg-white text-slate-600 border-slate-200 hover:bg-slate-50";
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
      {/* Title & Save Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
        <div>
          <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>Student Attendance for {date}</span>
            <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">
              {className}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 text-[10px] font-bold">
              {totalItems} Students
            </span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Select attendance status for each student. Click "Save Attendance Sheet" to record in official logs.
          </p>
        </div>

        <button
          onClick={onSaveAttendance}
          disabled={isSaving || sheet.length === 0}
          className="px-5 py-2.5 rounded-2xl bg-teal-700 hover:bg-teal-800 active:scale-95 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 self-end sm:self-auto"
        >
          {isSaving ? (
            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg className="w-4 h-4 text-teal-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
          )}
          <span>{isSaving ? "Saving Sheet..." : "Save Attendance Sheet"}</span>
        </button>
      </div>

      {sheet.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <h4 className="text-sm font-bold text-slate-800">No Students Found for {className}</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No active student records matched this class selection. Try selecting "All" or a different class.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">GR #</th>
                  <th className="py-3 px-3">Student Name</th>
                  <th className="py-3 px-3">Father Name</th>
                  <th className="py-3 px-3">Class & Sec</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3 text-center">Attendance Status</th>
                  <th className="py-3 px-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {sheet.map((r) => {
                  const isOrphanage = r.student_type?.toLowerCase() === "orphanage";
                  return (
                    <tr
                      key={r.gr_number}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* GR Number */}
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                        {r.gr_number}
                      </td>

                      {/* Student Name */}
                      <td className="py-3 px-3 font-bold text-slate-900 whitespace-nowrap">
                        {r.student_name}
                      </td>

                      {/* Father Name */}
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {r.father_name || "—"}
                      </td>

                      {/* Class & Section */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-semibold text-slate-800">{r.class_name}</span>
                        {r.section && (
                          <span className="ml-1 text-[11px] text-slate-500 font-mono">({r.section})</span>
                        )}
                      </td>

                      {/* Student Type */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {isOrphanage ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            Orphanage
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                            Regular
                          </span>
                        )}
                      </td>

                      {/* Status Toggle Buttons */}
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-center gap-1">
                          {statuses.map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => onUpdateRowStatus(r.gr_number, st)}
                              className={`px-2.5 py-1 text-[11px] rounded-lg border transition-all cursor-pointer ${getStatusButtonClass(
                                r.status,
                                st
                              )}`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>

                      {/* Remarks Input */}
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={r.remarks || ""}
                          onChange={(e) => onUpdateRowRemarks(r.gr_number, e.target.value)}
                          placeholder="Optional remarks..."
                          className="w-full px-2.5 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-teal-500"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View */}
          <div className="sm:hidden divide-y divide-slate-100">
            {sheet.map((r) => {
              const isOrphanage = r.student_type?.toLowerCase() === "orphanage";
              return (
                <div key={r.gr_number} className="p-4 space-y-3 bg-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-teal-800">#{r.gr_number}</span>
                        <span className="font-black text-sm text-slate-900">{r.student_name}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {r.class_name} {r.section ? `• Sec ${r.section}` : ""} • S/O {r.father_name || "N/A"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedRow(r)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-lg border border-slate-200 text-xs"
                      title="View student details drawer"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </button>
                  </div>

                  {/* Status Toggle Row */}
                  <div className="grid grid-cols-4 gap-1">
                    {statuses.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateRowStatus(r.gr_number, st)}
                        className={`py-1.5 text-[11px] text-center rounded-xl border transition-all ${getStatusButtonClass(
                          r.status,
                          st
                        )}`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  {/* Remarks on Mobile */}
                  <input
                    type="text"
                    value={r.remarks || ""}
                    onChange={(e) => onUpdateRowRemarks(r.gr_number, e.target.value)}
                    placeholder="Add remarks..."
                    className="w-full px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 placeholder-slate-400 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>

          {/* Pagination Controls (Max 10 on PC, 5 on Mobile) */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <PaginationControls
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              onPageChange={onPageChange}
              itemsLabel="students"
            />
          </div>
        </>
      )}

      {/* Mobile Drawer Detail */}
      {selectedRow && (
        <MobileTableDrawer
          isOpen={Boolean(selectedRow)}
          onClose={() => setSelectedRow(null)}
          title={`Student: ${selectedRow.student_name}`}
        >
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">GR Number</span>
              <span className="font-mono font-bold text-slate-800">{selectedRow.gr_number}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Student Name</span>
              <span className="font-bold text-slate-800">{selectedRow.student_name}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Father Name</span>
              <span className="font-semibold text-slate-700">{selectedRow.father_name || "—"}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Class & Section</span>
              <span className="font-semibold text-slate-700">
                {selectedRow.class_name} {selectedRow.section ? `(${selectedRow.section})` : ""}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Category</span>
              <span className="font-bold text-slate-700">{selectedRow.student_type || "Regular"}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Date</span>
              <span className="font-mono font-bold text-slate-800">{date}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Status</span>
              <span className="font-bold text-teal-700">{selectedRow.status}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Remarks</span>
              <span className="text-slate-700">{selectedRow.remarks || "No remarks"}</span>
            </div>
          </div>
        </MobileTableDrawer>
      )}
    </div>
  );
};
