"use client";

import React, { useState } from "react";
import type { TeacherRecord } from "../../types/teacher";
import { MobileTableDrawer } from "../common/MobileTableDrawer";
import { PaginationControls } from "../common/PaginationControls";

interface TeacherTableProps {
  teachers: TeacherRecord[];
  isLoading: boolean;
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (newPage: number) => void;
  onEdit: (teacher: TeacherRecord) => void;
  onToggleStatus: (id: string, newStatus: "Active" | "Left") => void;
  onDelete: (id: string, name: string) => void;
}

export const TeacherTable: React.FC<TeacherTableProps> = ({
  teachers,
  isLoading,
  page,
  totalPages,
  totalItems,
  onPageChange,
  onEdit,
  onToggleStatus,
  onDelete,
}) => {
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherRecord | null>(null);

  const formatPkr = (val: number | undefined) => {
    return `PKR ${(val || 0).toLocaleString("en-PK")}`;
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
      {/* Title Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50">
        <div>
          <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>Faculty Roster</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 text-[10px] font-bold">
              {totalItems.toLocaleString()} Total
            </span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Registered educators, subject assignments, salary packages, and active status.
          </p>
        </div>
        <div className="text-[11px] text-slate-400 font-medium">
          Showing page {page} of {totalPages}
        </div>
      </div>

      {isLoading ? (
        <div className="p-8 text-center space-y-3">
          <div className="inline-block w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading faculty records...</p>
        </div>
      ) : teachers.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h4 className="text-sm font-bold text-slate-800">No Teachers Found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No teacher profiles matched your search or filter criteria. Click "Add Teacher" above to register faculty.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Teacher ID</th>
                  <th className="py-3 px-3">Name & Father Name</th>
                  <th className="py-3 px-3">Designation & Subject</th>
                  <th className="py-3 px-3">Contact / CNIC</th>
                  <th className="py-3 px-3 text-right">Base Salary</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {teachers.map((t) => {
                  const isActive = t.status === "Active";
                  return (
                    <tr
                      key={t._id}
                      onClick={() => setSelectedTeacher(t)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      {/* Teacher ID */}
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200">
                          {t.teacher_id}
                        </span>
                      </td>

                      {/* Name */}
                      <td className="py-3 px-3">
                        <div className="leading-tight">
                          <span className="font-bold text-slate-900">{t.name}</span>
                          {t.father_or_husband_name && (
                            <span className="text-[10px] text-slate-400 block">
                              S/O, D/O, W/O {t.father_or_husband_name}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Designation & Subject */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="leading-tight">
                          <span className="font-semibold text-slate-800">{t.designation}</span>
                          <span className="text-[10px] text-teal-700 font-medium block">
                            {t.subject_specialization || "General"}
                          </span>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-slate-600">
                        <div>{t.phone || "-"}</div>
                        {t.cnic && <div className="text-[10px] text-slate-400">{t.cnic}</div>}
                      </td>

                      {/* Salary */}
                      <td className="py-3 px-3 text-right font-mono font-black text-emerald-700 whitespace-nowrap">
                        {formatPkr(t.monthly_base_salary)}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                            isActive
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => onEdit(t)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-white active:scale-90 transition-all cursor-pointer shadow-2xs"
                            title="Edit Teacher"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>

                          <button
                            onClick={() => onToggleStatus(t._id, isActive ? "Left" : "Active")}
                            className={`p-1.5 rounded-lg border text-xs font-semibold cursor-pointer active:scale-90 transition-all shadow-2xs ${
                              isActive
                                ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            }`}
                            title={isActive ? "Mark as Left" : "Reactivate to Active"}
                          >
                            <span className="text-[10px] font-bold">
                              {isActive ? "Mark Left" : "Reactivate"}
                            </span>
                          </button>

                          <button
                            onClick={() => onDelete(t._id, t.name)}
                            className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 active:scale-90 transition-all cursor-pointer shadow-2xs"
                            title="Delete Teacher Record"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card / Row View */}
          <div className="sm:hidden divide-y divide-slate-100">
            {teachers.map((t) => {
              const isActive = t.status === "Active";
              return (
                <div
                  key={t._id}
                  onClick={() => setSelectedTeacher(t)}
                  className="p-3.5 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-slate-800">
                      {t.teacher_id}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${
                        isActive
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 leading-tight">
                        {t.name}
                      </h4>
                      <p className="text-[11px] text-teal-700 font-medium mt-0.5">
                        {t.designation} • {t.subject_specialization || "General"}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black text-emerald-700 font-mono">
                        {formatPkr(t.monthly_base_salary)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                    <span>Phone: <strong className="text-slate-600 font-mono">{t.phone || "-"}</strong></span>
                    <span className="text-teal-700 font-bold flex items-center gap-1">
                      Tap for details & actions
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                      </svg>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Controls */}
          <PaginationControls
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsLabel="teachers"
            onPageChange={onPageChange}
          />
        </>
      )}

      {/* Drawer for Mobile Row Inspection and Actions */}
      <MobileTableDrawer
        isOpen={Boolean(selectedTeacher)}
        onClose={() => setSelectedTeacher(null)}
        title={selectedTeacher?.name || "Teacher Details"}
        subtitle={selectedTeacher ? `ID: ${selectedTeacher.teacher_id} • ${selectedTeacher.designation}` : undefined}
        badge={
          selectedTeacher ? (
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                selectedTeacher.status === "Active"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {selectedTeacher.status}
            </span>
          ) : undefined
        }
      >
        {selectedTeacher && (
          <div className="space-y-4 text-xs">
            {/* Salary Package Box */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                  Agreed Base Monthly Salary
                </span>
                <span className="text-lg font-black text-emerald-900 font-mono">
                  {formatPkr(selectedTeacher.monthly_base_salary)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-emerald-700 block font-medium">Payment Mode</span>
                <span className="font-bold text-xs text-slate-800">{selectedTeacher.bank_account_info || "Cash"}</span>
              </div>
            </div>

            {/* Profile Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Father / Husband</span>
                <span className="font-bold text-slate-800">{selectedTeacher.father_or_husband_name || "-"}</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Subject Specialization</span>
                <span className="font-bold text-slate-800">{selectedTeacher.subject_specialization || "General"}</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Phone</span>
                <span className="font-bold text-slate-800 font-mono">{selectedTeacher.phone || "-"}</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">CNIC</span>
                <span className="font-bold text-slate-800 font-mono">{selectedTeacher.cnic || "-"}</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Qualification</span>
                <span className="font-bold text-slate-800">{selectedTeacher.qualification || "-"}</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Joining Date</span>
                <span className="font-bold text-slate-800">
                  {selectedTeacher.joining_date
                    ? new Date(selectedTeacher.joining_date).toLocaleDateString("en-PK")
                    : "-"}
                </span>
              </div>
            </div>

            {/* Assigned Classes */}
            {selectedTeacher.assigned_classes && selectedTeacher.assigned_classes.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Assigned Classes
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTeacher.assigned_classes.map((cls, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 text-[11px]">
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Address & Notes */}
            {selectedTeacher.address && (
              <div className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <strong className="text-slate-800">Address: </strong>
                {selectedTeacher.address}
              </div>
            )}

            {/* Drawer Actions */}
            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => {
                  const t = selectedTeacher;
                  setSelectedTeacher(null);
                  onEdit(t);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                <span>Edit Teacher Profile</span>
              </button>

              <button
                onClick={() => {
                  const t = selectedTeacher;
                  setSelectedTeacher(null);
                  onToggleStatus(t._id, t.status === "Active" ? "Left" : "Active");
                }}
                className={`w-full py-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                  selectedTeacher.status === "Active"
                    ? "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"
                    : "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                }`}
              >
                <span>{selectedTeacher.status === "Active" ? "Mark Faculty as Left" : "Reactivate Faculty"}</span>
              </button>

              <button
                onClick={() => {
                  const t = selectedTeacher;
                  setSelectedTeacher(null);
                  onDelete(t._id, t.name);
                }}
                className="w-full py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span>Delete Teacher Record</span>
              </button>
            </div>
          </div>
        )}
      </MobileTableDrawer>
    </div>
  );
};
