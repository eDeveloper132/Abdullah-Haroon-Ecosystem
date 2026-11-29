"use client";

import React, { useState } from "react";
import type { AttendanceSheetRow, AttendanceStatus } from "../../types/attendance";
import { PaginationControls } from "../common/PaginationControls";
import { MobileTableDrawer } from "../common/MobileTableDrawer";

interface AttendanceSheetProps {
  sheet: AttendanceSheetRow[];
  date: string;
  onUpdateRowStatus: (teacher_id: string, status: AttendanceStatus) => void;
  onUpdateRowField: (teacher_id: string, field: "check_in_time" | "check_out_time" | "remarks", value: string) => void;
  onSaveAttendance: () => Promise<void>;
  isSaving: boolean;
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (newPage: number) => void;
}

export const AttendanceSheet: React.FC<AttendanceSheetProps> = ({
  sheet,
  date,
  onUpdateRowStatus,
  onUpdateRowField,
  onSaveAttendance,
  isSaving,
  page,
  totalPages,
  totalItems,
  onPageChange,
}) => {
  const [selectedRow, setSelectedRow] = useState<AttendanceSheetRow | null>(null);

  const statuses: AttendanceStatus[] = ["Present", "Absent", "Late", "Leave", "Half-Day"];

  const getStatusButtonClass = (currStatus: AttendanceStatus, targetStatus: AttendanceStatus) => {
    const isSelected = currStatus === targetStatus;
    if (isSelected) {
      switch (targetStatus) {
        case "Present":
          return "bg-emerald-600 text-white font-bold border-emerald-600 shadow-2xs";
        case "Absent":
          return "bg-red-600 text-white font-bold border-red-600 shadow-2xs";
        case "Late":
          return "bg-amber-600 text-white font-bold border-amber-600 shadow-2xs";
        case "Leave":
          return "bg-purple-600 text-white font-bold border-purple-600 shadow-2xs";
        case "Half-Day":
          return "bg-blue-600 text-white font-bold border-blue-600 shadow-2xs";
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
            <span>Daily Attendance Sheet for {date}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 text-[10px] font-bold">
              {totalItems} Teachers
            </span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Click any status pill to update. Click "Save Attendance" to permanently record.
          </p>
        </div>

        <button
          onClick={onSaveAttendance}
          disabled={isSaving}
          className="px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 self-end sm:self-auto"
        >
          {isSaving ? (
            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
          <h4 className="text-sm font-bold text-slate-800">No Active Faculty Registered</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Please register teachers in the Teacher Records tab before recording daily attendance.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Teacher</th>
                  <th className="py-3 px-3">Designation</th>
                  <th className="py-3 px-3">Attendance Status</th>
                  <th className="py-3 px-3">Check In</th>
                  <th className="py-3 px-3">Check Out</th>
                  <th className="py-3 px-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {sheet.map((row) => (
                  <tr key={row.teacher_id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Teacher Info */}
                    <td className="py-3 px-4">
                      <div className="leading-tight">
                        <span className="font-bold text-slate-900">{row.name}</span>
                        <span className="text-[10px] text-slate-400 block font-mono">
                          {row.teacher_id}
                        </span>
                      </div>
                    </td>

                    {/* Designation */}
                    <td className="py-3 px-3 text-slate-600 font-medium whitespace-nowrap">
                      {row.designation}
                    </td>

                    {/* Status Button Pills */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1">
                        {statuses.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => onUpdateRowStatus(row.teacher_id, st)}
                            className={`px-2.5 py-1 rounded-lg border text-[10px] cursor-pointer transition-all active:scale-95 ${getStatusButtonClass(
                              row.status,
                              st
                            )}`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>

                    {/* Check In Time */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <input
                        type="text"
                        value={row.check_in_time || ""}
                        onChange={(e) => onUpdateRowField(row.teacher_id, "check_in_time", e.target.value)}
                        placeholder="07:45 AM"
                        className="w-24 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Check Out Time */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <input
                        type="text"
                        value={row.check_out_time || ""}
                        onChange={(e) => onUpdateRowField(row.teacher_id, "check_out_time", e.target.value)}
                        placeholder="01:30 PM"
                        className="w-24 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Remarks */}
                    <td className="py-3 px-3">
                      <input
                        type="text"
                        value={row.remarks || ""}
                        onChange={(e) => onUpdateRowField(row.teacher_id, "remarks", e.target.value)}
                        placeholder="e.g. Leave applied, sick..."
                        className="w-full max-w-xs px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View with Drawer Inspection */}
          <div className="sm:hidden divide-y divide-slate-100">
            {sheet.map((row) => (
              <div key={row.teacher_id} className="p-3.5 space-y-2.5 hover:bg-slate-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900">{row.name}</h4>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {row.teacher_id} • {row.designation}
                    </span>
                  </div>
                  <button
                    onClick={() => setSelectedRow(row)}
                    className="text-[10px] font-bold text-indigo-700 p-1 cursor-pointer"
                  >
                    Details & Times ›
                  </button>
                </div>

                {/* Status Selector Pills on Mobile */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  {statuses.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateRowStatus(row.teacher_id, st)}
                      className={`px-2 py-1 rounded-lg border text-[10px] shrink-0 active:scale-95 ${getStatusButtonClass(
                        row.status,
                        st
                      )}`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls (Max 10 on PC, 5 on Mobile) */}
          <PaginationControls
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsLabel="teachers"
            onPageChange={onPageChange}
          />
        </>
      )}

      {/* Mobile Drawer for Detailed Time & Remarks Adjustment */}
      <MobileTableDrawer
        isOpen={Boolean(selectedRow)}
        onClose={() => setSelectedRow(null)}
        title={selectedRow?.name || "Teacher Attendance"}
        subtitle={selectedRow ? `${selectedRow.teacher_id} • ${date}` : undefined}
      >
        {selectedRow && (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Attendance Status
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {statuses.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      onUpdateRowStatus(selectedRow.teacher_id, st);
                      setSelectedRow({ ...selectedRow, status: st });
                    }}
                    className={`py-2 rounded-xl border text-xs font-bold ${getStatusButtonClass(
                      selectedRow.status,
                      st
                    )}`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Check-In Time
                </label>
                <input
                  type="text"
                  value={selectedRow.check_in_time || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateRowField(selectedRow.teacher_id, "check_in_time", val);
                    setSelectedRow({ ...selectedRow, check_in_time: val });
                  }}
                  placeholder="07:45 AM"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Check-Out Time
                </label>
                <input
                  type="text"
                  value={selectedRow.check_out_time || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateRowField(selectedRow.teacher_id, "check_out_time", val);
                    setSelectedRow({ ...selectedRow, check_out_time: val });
                  }}
                  placeholder="01:30 PM"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Remarks / Leave Reason
              </label>
              <textarea
                rows={2}
                value={selectedRow.remarks || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateRowField(selectedRow.teacher_id, "remarks", val);
                  setSelectedRow({ ...selectedRow, remarks: val });
                }}
                placeholder="Reason or notes..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs resize-none"
              />
            </div>

            <button
              onClick={() => setSelectedRow(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs"
            >
              Done
            </button>
          </div>
        )}
      </MobileTableDrawer>
    </div>
  );
};
