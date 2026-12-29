"use client";

import React, { useState } from "react";
import * as XLSX from "xlsx";
import type { StudentRecord, StudentStatsData } from "../../types/student";
import { ResponsiveTableContainer } from "../common/ResponsiveTableContainer";
import { PaginationControls } from "../common/PaginationControls";
import { MobileTableDrawer } from "../common/MobileTableDrawer";
import { SCHOOL_CLASSES } from "../../utils/classes";

interface StudentDatabaseViewProps {
  readOnly?: boolean;
  canViewLedger?: boolean;
  hideFinancials?: boolean;
  canExport?: boolean;
  students: StudentRecord[];
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  search: string;
  selectedClass: string;
  selectedCategory: string;
  stats: StudentStatsData | null;
  deletingId?: string | null;
  activeTab: "active" | "left";
  onTabChange: (tab: "active" | "left") => void;
  onSearchChange: (q: string) => void;
  onClassChange: (cls: string) => void;
  onCategoryChange: (cat: string) => void;
  onPageChange: (newPage: number) => void;
  onRefresh: () => void;
  onDeleteStudent: (id: string, name: string, gr: string) => void;
  onBatchDeleteStudents: (ids: string[]) => void;
  onEditStudent: (student: StudentRecord) => void;
  onToggleStatus: (student: StudentRecord, target: "Active" | "Left") => void;
  onViewLedger: (grNumber: string) => void;
}

export const StudentDatabaseView: React.FC<StudentDatabaseViewProps> = ({
  readOnly = false,
  canViewLedger = true,
  hideFinancials = false,
  canExport = true,
  students,
  total,
  page,
  totalPages,
  loading,
  search,
  selectedClass,
  selectedCategory,
  stats,
  deletingId,
  activeTab,
  onTabChange,
  onSearchChange,
  onClassChange,
  onCategoryChange,
  onPageChange,
  onRefresh,
  onDeleteStudent,
  onBatchDeleteStudents,
  onEditStudent,
  onToggleStatus,
  onViewLedger,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drawerStudent, setDrawerStudent] = useState<StudentRecord | null>(null);

  const filteredStudents = students.filter((s) => {
    if (selectedClass !== "all" && s.class_name.toLowerCase() !== selectedClass.toLowerCase()) {
      return false;
    }
    if (selectedCategory !== "all") {
      const isOrph = s.student_type?.toLowerCase() === "orphanage" || s.fee_exempt;
      if (selectedCategory === "Orphanage" && !isOrph) return false;
      if (selectedCategory === "Regular" && isOrph) return false;
    }
    return true;
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(filteredStudents.map((s) => s._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const handleBatchDeleteClick = () => {
    if (selectedIds.length === 0) return;
    const confirmed = confirm(
      `Are you sure you want to permanently delete ${selectedIds.length} selected student record(s)?`
    );
    if (!confirmed) return;
    onBatchDeleteStudents(selectedIds);
    setSelectedIds([]);
  };

  const handleExportExcel = () => {
    if (filteredStudents.length === 0) {
      alert("No student records available to export.");
      return;
    }

    const exportData = filteredStudents.map((s) => ({
      "GR Number": s.gr_number,
      "Student Name": s.student_name,
      "Father Name": s.father_name,
      Class: s.class_name,
      Category: s.student_type,
      "Monthly Fee (PKR)": s.monthly_fee ?? 0,
      "Fee Exemption": s.fee_exempt ? "Yes" : "No",
      Status: s.status,
      "Admission Date": s.admission_date
        ? new Date(s.admission_date).toISOString().split("T")[0]
        : "",
      "Left Date": s.left_date
        ? new Date(s.left_date).toISOString().split("T")[0]
        : "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, activeTab === "active" ? "Active Students" : "Left Students Archive");
    XLSX.writeFile(workbook, `Students_${activeTab}_Export_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const allSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((s) => selectedIds.includes(s._id));

  const tableColSpan = 10 - (readOnly ? 1 : 0) - (hideFinancials ? 2 : 0);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {hideFinancials ? "Student Classroom Roster" : "Student Admissions Registry"}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            {hideFinancials
              ? "Academic student directory by GR Number, class, and enrollment status (financial billing details restricted)."
              : "Student master records, locked individual monthly fees, lifecycle tracking (Active vs. Left), and fee ledgers."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canExport && (
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 transition-all cursor-pointer"
            >
              <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export to Excel
            </button>
          )}

          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-all cursor-pointer"
          >
            <svg className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Quick Stats Banner */}
      {stats && (
        <div className={`grid grid-cols-2 ${hideFinancials ? "sm:grid-cols-3" : "sm:grid-cols-4"} gap-4`}>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-xs font-medium text-slate-500">Total Enrolled</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-xs font-medium text-emerald-600">Active Students</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.active}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-xs font-medium text-rose-600">Left / Inactive Archive</div>
            <div className="text-2xl font-bold text-rose-600 mt-1">{stats.left ?? (stats.total - stats.active)}</div>
          </div>
          {!hideFinancials && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="text-xs font-medium text-teal-600">Orphanage (Fee Exempt)</div>
              <div className="text-2xl font-bold text-teal-600 mt-1">{stats.feeExempt}</div>
            </div>
          )}
        </div>
      )}

      {/* Section 5: Student Management Tabs (Active Students vs. Left Archive) */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => onTabChange("active")}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "active"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <span>Active Students List (Default View)</span>
          <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
            activeTab === "active" ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-700"
          }`}>
            {stats ? stats.active : total}
          </span>
        </button>

        <button
          onClick={() => onTabChange("left")}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "left"
              ? "bg-rose-950 text-white shadow-sm"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <span>Left Students Archive</span>
          <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
            activeTab === "left" ? "bg-rose-500 text-white" : "bg-slate-100 text-slate-700"
          }`}>
            {stats ? (stats.left ?? (stats.total - stats.active)) : 0}
          </span>
        </button>
      </div>

      {/* Batch Actions Bar (when items selected) */}
      {!readOnly && selectedIds.length > 0 && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
            <span className="text-xs font-bold text-rose-900">
              {selectedIds.length} student record(s) selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedIds([])}
              className="px-3 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
            >
              Deselect All
            </button>
            <button
              onClick={handleBatchDeleteClick}
              className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete Selected ({selectedIds.length})
            </button>
          </div>
        </div>
      )}

      {/* Search & Records Table Container */}
      <ResponsiveTableContainer
        headerSlot={
          <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <input
                  type="text"
                  placeholder="Search GR #, student name, father name..."
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                <svg className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>

              {/* Class Filter (Rule 2: No Sections) */}
              <select
                value={selectedClass}
                onChange={(e) => onClassChange(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800"
              >
                <option value="all">All Classes</option>
                {SCHOOL_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>

              {/* Category Filter (Hidden when financial/welfare fields restricted) */}
              {!hideFinancials && (
                <select
                  value={selectedCategory}
                  onChange={(e) => onCategoryChange(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800"
                >
                  <option value="all">All Categories</option>
                  <option value="Regular">Regular Students</option>
                  <option value="Orphanage">Orphanage (Fee Exempt)</option>
                </select>
              )}
            </div>

            <div className="text-xs text-slate-500 shrink-0">
              Showing: <span className="font-bold text-slate-800">{filteredStudents.length}</span> of {total}
            </div>
          </div>
        }
        footerSlot={
          <PaginationControls
            page={page}
            totalPages={totalPages}
            totalItems={total}
            itemsLabel="students"
            onPageChange={onPageChange}
          />
        }
      >
        {/* Database Table */}
        <table className="w-full text-left text-xs text-slate-700 min-w-[750px]">
          <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
            <tr>
              {!readOnly && (
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </th>
              )}
              <th className="py-3 px-3">GR Number</th>
              <th className="py-3 px-4">Student Full Name</th>
              <th className="py-3 px-4">Father Name</th>
              <th className="py-3 px-3">Class / Grade</th>
              {!hideFinancials && <th className="py-3 px-3">Category</th>}
              {!hideFinancials && <th className="py-3 px-3 text-right">Monthly Fee</th>}
              <th className="py-3 px-3 text-center">Status</th>
              <th className="py-3 px-3">
                {activeTab === "left" ? "Left Date" : "Admission Date"}
              </th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={tableColSpan} className="py-12 text-center text-slate-400">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
                    Loading student records...
                  </div>
                </td>
              </tr>
            ) : filteredStudents.length === 0 ? (
              <tr>
                <td colSpan={tableColSpan} className="py-12 text-center text-slate-400">
                  No {activeTab === "active" ? "active" : "left/archived"} student records found matching the filter.
                </td>
              </tr>
            ) : (
              filteredStudents.map((s) => {
                const isSelected = !readOnly && selectedIds.includes(s._id);
                const isLeft = String(s.status).toLowerCase() === "left";
                const isOrphanage = s.student_type?.toLowerCase() === "orphanage" || s.fee_exempt;
                const feeDisplay = isOrphanage ? 0 : (s.monthly_fee ?? 0);

                return (
                  <tr
                    key={s._id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      isSelected ? "bg-emerald-50/40" : ""
                    }`}
                  >
                    {!readOnly && (
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => handleSelectRow(s._id, e.target.checked)}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                      </td>
                    )}
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">{s.gr_number}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{s.student_name}</td>
                    <td className="py-3 px-4 text-slate-700">{s.father_name}</td>
                    <td className="py-3 px-3 font-medium text-emerald-800">{s.class_name}</td>
                    {!hideFinancials && (
                      <td className="py-3 px-3">
                        <span
                          className={`capitalize px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isOrphanage
                              ? "bg-teal-100 text-teal-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {isOrphanage ? "Orphanage (Exempt)" : "Regular"}
                        </span>
                      </td>
                    )}
                    {!hideFinancials && (
                      <td className="py-3 px-3 text-right font-mono font-bold">
                        {isOrphanage ? (
                          <span className="text-emerald-700 text-[10px] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            PKR 0 (Free)
                          </span>
                        ) : (
                          <span className="text-slate-900">PKR {feeDisplay.toLocaleString()}</span>
                        )}
                      </td>
                    )}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                          isLeft
                            ? "bg-rose-100 text-rose-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {isLeft ? "Left" : "Active"}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-500 text-[11px]">
                      {activeTab === "left" && s.left_date
                        ? new Date(s.left_date).toISOString().split("T")[0]
                        : s.admission_date
                        ? new Date(s.admission_date).toISOString().split("T")[0]
                        : "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {/* Mobile Drawer Trigger Button */}
                        <button
                          onClick={() => setDrawerStudent(s)}
                          title="View Details in Mobile Drawer"
                          className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition-all cursor-pointer"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
                          </svg>
                          <span>Details</span>
                        </button>

                        {/* Desktop Actions */}
                        {readOnly && !canViewLedger && (
                          <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-semibold">
                            Read-only
                          </span>
                        )}
                        {/* View Ledger Action */}
                        {canViewLedger && (
                          <button
                            onClick={() => onViewLedger(s.gr_number)}
                            title="View Student Fee Ledger"
                            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-semibold transition-all cursor-pointer"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span>Ledger</span>
                          </button>
                        )}

                        {!readOnly && (
                          <>
                            {/* Lifecycle Status Toggle */}
                            {isLeft ? (
                              <button
                                onClick={() => onToggleStatus(s, "Active")}
                                title="Reactivate Student to Active Status"
                                className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-all shadow-2xs cursor-pointer"
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                                <span>Reactivate</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => onToggleStatus(s, "Left")}
                                title="Mark Student as Left (Archive)"
                                className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 text-[11px] font-semibold transition-all cursor-pointer"
                              >
                                <span>Mark Left</span>
                              </button>
                            )}

                            {/* Edit Student */}
                            <button
                              onClick={() => onEditStudent(s)}
                              title="Edit Student"
                              className="hidden sm:inline-flex p-1 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>

                            {/* Delete Student */}
                            <button
                              onClick={() => onDeleteStudent(s._id, s.student_name, s.gr_number)}
                              disabled={deletingId === s._id}
                              title="Delete Student Record"
                              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                              {deletingId === s._id ? "..." : "Delete"}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </ResponsiveTableContainer>

      {/* Mobile Drawer for Student Record */}
      <MobileTableDrawer
        isOpen={Boolean(drawerStudent)}
        onClose={() => setDrawerStudent(null)}
        title={drawerStudent?.student_name || "Student Details"}
        subtitle={drawerStudent ? `GR #${drawerStudent.gr_number} • ${drawerStudent.class_name}` : undefined}
        badge={
          drawerStudent && (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                String(drawerStudent.status).toLowerCase() === "left"
                  ? "bg-rose-100 text-rose-800 border border-rose-200"
                  : "bg-emerald-100 text-emerald-800 border border-emerald-200"
              }`}
            >
              {String(drawerStudent.status).toLowerCase() === "left" ? "Left" : "Active"}
            </span>
          )
        }
        actions={
          drawerStudent && (canViewLedger || !readOnly) && (
            <div className="w-full grid grid-cols-2 gap-2">
              {canViewLedger && (
                <button
                  onClick={() => {
                    const gr = drawerStudent.gr_number;
                    setDrawerStudent(null);
                    onViewLedger(gr);
                  }}
                  className={`${readOnly ? "col-span-2" : ""} w-full px-3 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Fee Ledger
                </button>
              )}

              {!readOnly && (
                <>
                  <button
                    onClick={() => {
                      const s = drawerStudent;
                      setDrawerStudent(null);
                      onEditStudent(s);
                    }}
                    className="w-full px-3 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Edit Student
                  </button>

                  {String(drawerStudent.status).toLowerCase() === "left" ? (
                    <button
                      onClick={() => {
                        const s = drawerStudent;
                        setDrawerStudent(null);
                        onToggleStatus(s, "Active");
                      }}
                      className="w-full px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Reactivate
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        const s = drawerStudent;
                        setDrawerStudent(null);
                        onToggleStatus(s, "Left");
                      }}
                      className="w-full px-3 py-2.5 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      Mark as Left
                    </button>
                  )}

                  <button
                    onClick={() => {
                      const s = drawerStudent;
                      setDrawerStudent(null);
                      onDeleteStudent(s._id, s.student_name, s.gr_number);
                    }}
                    disabled={deletingId === drawerStudent._id}
                    className="w-full px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Delete Record
                  </button>
                </>
              )}
            </div>
          )
        }
      >
        {drawerStudent && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Father Name</span>
                <span className="font-semibold text-slate-800">{drawerStudent.father_name}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Class / Grade</span>
                <span className="font-bold text-emerald-800">{drawerStudent.class_name}</span>
              </div>
            </div>

            {!hideFinancials && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 font-semibold uppercase block">Monthly Fee</span>
                  <span className="font-mono font-bold text-slate-900">
                    {drawerStudent.student_type?.toLowerCase() === "orphanage"
                      ? "Rs. 0 (Free)"
                      : `PKR ${(drawerStudent.monthly_fee || 0).toLocaleString()}`}
                  </span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 font-semibold uppercase block">Category</span>
                  <span className="font-semibold text-slate-800">
                    {drawerStudent.student_type?.toLowerCase() === "orphanage" ? "Orphanage (Fee Exempt)" : "Regular Student"}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-semibold uppercase block">Admission Date</span>
                <span className="font-mono text-slate-700">
                  {drawerStudent.admission_date ? new Date(drawerStudent.admission_date).toLocaleDateString() : "—"}
                </span>
              </div>
              {drawerStudent.left_date && (
                <div className="bg-rose-50 p-2.5 rounded-xl border border-rose-200/80">
                  <span className="text-[10px] text-rose-600 font-semibold uppercase block">Left Date</span>
                  <span className="font-mono text-rose-800 font-semibold">
                    {new Date(drawerStudent.left_date).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </MobileTableDrawer>
    </div>
  );
};
