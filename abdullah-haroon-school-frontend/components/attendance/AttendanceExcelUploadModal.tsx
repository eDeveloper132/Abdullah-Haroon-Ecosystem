"use client";

import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import type {
  ParsedTeacherAttendanceRow,
  ParsedStudentAttendanceRow,
} from "../../types/attendance";
import {
  parseTeacherAttendanceWorksheet,
  downloadTeacherAttendanceTemplate,
  parseStudentAttendanceWorksheet,
  downloadStudentAttendanceTemplate,
} from "../../utils/excelParser";
import {
  batchUploadTeacherAttendanceApi,
  batchUploadStudentAttendanceApi,
} from "../../services/api/attendanceApi";

interface AttendanceExcelUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: "teachers" | "students";
  onSuccess: () => void;
}

export const AttendanceExcelUploadModal: React.FC<AttendanceExcelUploadModalProps> = ({
  isOpen,
  onClose,
  initialType = "teachers",
  onSuccess,
}) => {
  const [activeType, setActiveType] = useState<"teachers" | "students">(initialType);
  const [file, setFile] = useState<File | null>(null);
  const [teacherRows, setTeacherRows] = useState<ParsedTeacherAttendanceRow[]>([]);
  const [studentRows, setStudentRows] = useState<ParsedStudentAttendanceRow[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadMessage, setUploadMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [previewPage, setPreviewPage] = useState<number>(1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleTypeSwitch = (type: "teachers" | "students") => {
    setActiveType(type);
    setFile(null);
    setTeacherRows([]);
    setStudentRows([]);
    setUploadMessage(null);
    setPreviewPage(1);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    processFile(selected);
  };

  const processFile = (inputFile: File) => {
    setFile(inputFile);
    setIsProcessing(true);
    setUploadMessage(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
          throw new Error("No sheet found in workbook");
        }
        const worksheet = workbook.Sheets[firstSheetName];
        if (!worksheet) {
          throw new Error("Cannot read first worksheet");
        }

        if (activeType === "teachers") {
          const rows = parseTeacherAttendanceWorksheet(worksheet);
          setTeacherRows(rows);
          setStudentRows([]);
        } else {
          const rows = parseStudentAttendanceWorksheet(worksheet);
          setStudentRows(rows);
          setTeacherRows([]);
        }
        setPreviewPage(1);
      } catch (err: any) {
        console.error("Attendance Excel parse error:", err);
        setUploadMessage({
          type: "error",
          text: `Failed to read file: ${err.message || "Invalid file format"}`,
        });
        setTeacherRows([]);
        setStudentRows([]);
      } finally {
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      setIsProcessing(false);
      setUploadMessage({ type: "error", text: "Error reading the uploaded file." });
    };

    reader.readAsArrayBuffer(inputFile);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      processFile(droppedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleClear = () => {
    setFile(null);
    setTeacherRows([]);
    setStudentRows([]);
    setUploadMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImport = async () => {
    setIsUploading(true);
    setUploadMessage(null);

    try {
      if (activeType === "teachers") {
        const validRows = teacherRows.filter((r) => r.isValid);
        if (validRows.length === 0) {
          setUploadMessage({ type: "error", text: "No valid teacher attendance entries found." });
          setIsUploading(false);
          return;
        }

        const entries = validRows.map((r) => ({
          date: r.date,
          teacher_id: r.teacher_id,
          teacher_name: r.teacher_name,
          designation: r.designation,
          status: r.status,
          check_in_time: r.check_in_time,
          check_out_time: r.check_out_time,
          remarks: r.remarks,
        }));

        const res = await batchUploadTeacherAttendanceApi(entries);
        if (res.success) {
          setUploadMessage({
            type: "success",
            text: res.message || `Successfully processed ${validRows.length} teacher attendance records!`,
          });
          setTimeout(() => {
            onSuccess();
            onClose();
          }, 1200);
        } else {
          setUploadMessage({ type: "error", text: res.message || "Failed to upload teacher attendance." });
        }
      } else {
        const validRows = studentRows.filter((r) => r.isValid);
        if (validRows.length === 0) {
          setUploadMessage({ type: "error", text: "No valid student attendance entries found." });
          setIsUploading(false);
          return;
        }

        const items = validRows.map((r) => ({
          date: r.date,
          gr_number: r.gr_number,
          student_name: r.student_name,
          class_name: r.class_name,
          section: r.section,
          status: r.status,
          remarks: r.remarks,
        }));

        const res = await batchUploadStudentAttendanceApi(items);
        if (res.success) {
          setUploadMessage({
            type: "success",
            text: res.message || `Successfully processed ${validRows.length} student attendance records!`,
          });
          setTimeout(() => {
            onSuccess();
            onClose();
          }, 1200);
        } else {
          setUploadMessage({ type: "error", text: res.message || "Failed to upload student attendance." });
        }
      }
    } catch (err: any) {
      setUploadMessage({
        type: "error",
        text: err.message || "Server error while importing attendance.",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const totalRowCount = activeType === "teachers" ? teacherRows.length : studentRows.length;
  const validCount =
    activeType === "teachers"
      ? teacherRows.filter((r) => r.isValid).length
      : studentRows.filter((r) => r.isValid).length;
  const invalidCount = totalRowCount - validCount;

  // Pagination for preview
  const previewLimit = 5;
  const totalPreviewPages = Math.ceil(totalRowCount / previewLimit) || 1;
  const paginatedTeacherRows = teacherRows.slice(
    (previewPage - 1) * previewLimit,
    previewPage * previewLimit
  );
  const paginatedStudentRows = studentRows.slice(
    (previewPage - 1) * previewLimit,
    previewPage * previewLimit
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">Import Attendance via Excel</h2>
              <p className="text-xs text-slate-500">Bulk upload daily roll call records</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (activeType === "teachers") downloadTeacherAttendanceTemplate();
                else downloadStudentAttendanceTemplate();
              }}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer"
              title="Download Excel Template"
            >
              <svg className="w-3.5 h-3.5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Download Template</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="px-5 pt-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/20">
          <div className="flex gap-2">
            <button
              onClick={() => handleTypeSwitch("teachers")}
              className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeType === "teachers"
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Teacher Attendance
            </button>
            <button
              onClick={() => handleTypeSwitch("students")}
              className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeType === "students"
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Student Attendance
            </button>
          </div>

          {/* Mobile Download Button */}
          <button
            onClick={() => {
              if (activeType === "teachers") downloadTeacherAttendanceTemplate();
              else downloadStudentAttendanceTemplate();
            }}
            className="sm:hidden mb-2 flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700"
          >
            <svg className="w-3 h-3 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Template</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Upload Dropzone */}
          {!file ? (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-indigo-50/20"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="text-sm font-bold text-slate-700">
                Click to select or drop {activeType === "teachers" ? "Teacher" : "Student"} Attendance Excel
              </p>
              <p className="text-xs text-slate-400 mt-1">Accepts .xlsx, .xls, .csv</p>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                  XLSX
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-slate-800 truncate max-w-xs">{file.name}</p>
                  <p className="text-[11px] text-slate-500">{(file.size / 1024).toFixed(1)} KB • {totalRowCount} rows detected</p>
                </div>
              </div>

              <button
                onClick={handleClear}
                className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
              >
                Change File
              </button>
            </div>
          )}

          {/* Feedback message */}
          {uploadMessage && (
            <div
              className={`p-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 ${
                uploadMessage.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
            >
              {uploadMessage.type === "success" ? (
                <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-rose-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              <span>{uploadMessage.text}</span>
            </div>
          )}

          {/* Parsed Summary & Preview */}
          {totalRowCount > 0 && (
            <div className="space-y-3">
              {/* Stat badges */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-100 rounded-xl p-2.5 text-center">
                  <p className="text-[10px] uppercase font-bold text-slate-500">Total Rows</p>
                  <p className="text-base font-bold text-slate-800">{totalRowCount}</p>
                </div>
                <div className="bg-emerald-50 rounded-xl p-2.5 text-center">
                  <p className="text-[10px] uppercase font-bold text-emerald-600">Valid to Import</p>
                  <p className="text-base font-bold text-emerald-700">{validCount}</p>
                </div>
                <div className="bg-rose-50 rounded-xl p-2.5 text-center">
                  <p className="text-[10px] uppercase font-bold text-rose-600">Errors</p>
                  <p className="text-base font-bold text-rose-700">{invalidCount}</p>
                </div>
              </div>

              {/* Preview Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  {activeType === "teachers" ? (
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                        <tr>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">ID</th>
                          <th className="px-3 py-2">Teacher Name</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">In / Out</th>
                          <th className="px-3 py-2 text-center">State</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {paginatedTeacherRows.map((r) => (
                          <tr key={r.id} className={r.isValid ? "hover:bg-slate-50/50" : "bg-rose-50/30"}>
                            <td className="px-3 py-2 font-mono text-slate-600">{r.date}</td>
                            <td className="px-3 py-2 font-mono font-bold text-slate-800">{r.teacher_id}</td>
                            <td className="px-3 py-2 text-slate-700">{r.teacher_name || "—"}</td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  r.status === "Present"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : r.status === "Absent"
                                    ? "bg-rose-100 text-rose-800"
                                    : r.status === "Late"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-blue-100 text-blue-800"
                                }`}
                              >
                                {r.status}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-[11px] text-slate-500">
                              {r.check_in_time} - {r.check_out_time}
                            </td>
                            <td className="px-3 py-2 text-center">
                              {r.isValid ? (
                                <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  Valid
                                </span>
                              ) : (
                                <span
                                  className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800"
                                  title={r.errors.join(", ")}
                                >
                                  {r.errors[0] || "Invalid"}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                        <tr>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">Class</th>
                          <th className="px-3 py-2">GR #</th>
                          <th className="px-3 py-2">Student Name</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2 text-center">State</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {paginatedStudentRows.map((r) => (
                          <tr key={r.id} className={r.isValid ? "hover:bg-slate-50/50" : "bg-rose-50/30"}>
                            <td className="px-3 py-2 font-mono text-slate-600">{r.date}</td>
                            <td className="px-3 py-2 font-semibold text-slate-700">
                              {r.class_name} {r.section ? `(${r.section})` : ""}
                            </td>
                            <td className="px-3 py-2 font-mono font-bold text-slate-800">{r.gr_number}</td>
                            <td className="px-3 py-2 text-slate-700">{r.student_name || "—"}</td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  r.status === "Present"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : r.status === "Absent"
                                    ? "bg-rose-100 text-rose-800"
                                    : r.status === "Late"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-purple-100 text-purple-800"
                                }`}
                              >
                                {r.status}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-center">
                              {r.isValid ? (
                                <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  Valid
                                </span>
                              ) : (
                                <span
                                  className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800"
                                  title={r.errors.join(", ")}
                                >
                                  {r.errors[0] || "Invalid"}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Preview Pagination */}
                {totalPreviewPages > 1 && (
                  <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Page {previewPage} of {totalPreviewPages}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                        disabled={previewPage <= 1}
                        className="px-2 py-1 rounded bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        onClick={() => setPreviewPage((p) => Math.min(totalPreviewPages, p + 1))}
                        disabled={previewPage >= totalPreviewPages}
                        className="px-2 py-1 rounded bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-end gap-2.5 bg-slate-50/50">
          <button
            onClick={onClose}
            disabled={isUploading}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            onClick={handleImport}
            disabled={validCount === 0 || isUploading || isProcessing}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUploading ? (
              <>
                <svg className="w-3.5 h-3.5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <span>Importing...</span>
              </>
            ) : (
              <span>Import {validCount} Records</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
