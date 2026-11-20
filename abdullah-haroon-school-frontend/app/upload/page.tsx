"use client";

import React, { useState, useRef, useEffect, ChangeEvent, DragEvent } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  sendStudentApi,
  getStudentsApi,
  getStudentStatsApi,
  StudentRecord,
  StudentPayload,
} from "../../controllers/api/dataApiHandling";

interface ParsedRow {
  id: string;
  gr_number: string;
  student_name: string;
  father_name: string;
  class_name: string;
  section: string;
  student_type: string;
  fee_exempt: boolean;
  status: string;
  admission_date: string;
  isValid: boolean;
  errors: string[];
  uploadStatus: "idle" | "uploading" | "success" | "skipped" | "error";
  uploadMessage?: string;
  actionTaken?: "created" | "updated" | "skipped";
}

// Normalize column headers so slight variations in user's Excel match properly
const normalizeKey = (key: string): string => {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
};

const mapExcelRow = (rawRow: Record<string, any>) => {
  const normalized: Record<string, any> = {};
  for (const [k, v] of Object.entries(rawRow)) {
    const clean = normalizeKey(k);
    if (["grnumber", "grno", "gr", "admissionno", "studentgr", "rollno"].includes(clean)) {
      normalized.gr_number = v;
    } else if (["studentname", "name", "fullname", "student"].includes(clean)) {
      normalized.student_name = v;
    } else if (["fathername", "father", "fathersname", "guardian", "guardianname"].includes(clean)) {
      normalized.father_name = v;
    } else if (["classname", "class", "grade", "standard"].includes(clean)) {
      normalized.class_name = v;
    } else if (["section", "sec"].includes(clean)) {
      normalized.section = v;
    } else if (["studenttype", "type", "category"].includes(clean)) {
      normalized.student_type = v;
    } else if (["feeexempt", "exempt", "feeexemption", "freeship"].includes(clean)) {
      normalized.fee_exempt = v;
    } else if (["status", "studentstatus"].includes(clean)) {
      normalized.status = v;
    } else if (["admissiondate", "dateofadmission", "admission", "doa", "date"].includes(clean)) {
      normalized.admission_date = v;
    } else {
      if (k === "gr_number") normalized.gr_number = v;
      if (k === "student_name") normalized.student_name = v;
      if (k === "father_name") normalized.father_name = v;
      if (k === "class_name") normalized.class_name = v;
      if (k === "section") normalized.section = v;
      if (k === "student_type") normalized.student_type = v;
      if (k === "fee_exempt") normalized.fee_exempt = v;
      if (k === "status") normalized.status = v;
      if (k === "admission_date") normalized.admission_date = v;
    }
  }
  return normalized;
};

const parseBooleanValue = (val: any): boolean => {
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val === 1;
  if (typeof val === "string") {
    const s = val.trim().toLowerCase();
    return ["yes", "true", "1", "exempt", "free", "y"].includes(s);
  }
  return false;
};

const formatDateValue = (val: any): string => {
  if (!val) return "";
  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().split("T")[0];
  }
  if (typeof val === "number") {
    // Excel serial date to JS date
    const utcDays = Math.floor(val - 25569);
    const date = new Date(utcDays * 86400 * 1000);
    return isNaN(date.getTime()) ? "" : date.toISOString().split("T")[0];
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return "";
    const parsed = new Date(trimmed);
    return isNaN(parsed.getTime()) ? trimmed : parsed.toISOString().split("T")[0];
  }
  return String(val);
};

export default function ExcelUploadPage() {
  const [activeTab, setActiveTab] = useState<"upload" | "database">("upload");
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<string>("");
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [searchFilter, setSearchFilter] = useState<string>("");

  // Upload execution state
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [currentRowIndex, setCurrentRowIndex] = useState<number>(0);
  const [uploadFinished, setUploadFinished] = useState<boolean>(false);

  // Database records state
  const [dbStudents, setDbStudents] = useState<StudentRecord[]>([]);
  const [dbTotal, setDbTotal] = useState<number>(0);
  const [dbPage, setDbPage] = useState<number>(1);
  const [dbSearch, setDbSearch] = useState<string>("");
  const [dbLoading, setDbLoading] = useState<boolean>(false);
  const [dbStats, setDbStats] = useState<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef<boolean>(false);
  const pauseRef = useRef<boolean>(false);
  const rowsRef = useRef<ParsedRow[]>([]);
  rowsRef.current = rows;

  // Drag and drop state
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Load database students when switching to database tab
  useEffect(() => {
    if (activeTab === "database") {
      fetchDatabaseStudents(1, dbSearch);
      fetchStats();
    }
  }, [activeTab]);

  const fetchStats = async () => {
    const res = await getStudentStatsApi();
    if (res.success && res.stats) {
      setDbStats(res.stats);
    }
  };

  const fetchDatabaseStudents = async (page: number, q: string) => {
    setDbLoading(true);
    const res = await getStudentsApi({ page, limit: 20, q });
    if (res.success) {
      setDbStudents(res.data);
      setDbTotal(res.total);
      setDbPage(res.page);
    }
    setDbLoading(false);
  };

  // Download Sample Template
  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        gr_number: "1001",
        student_name: "Muhammad Ali",
        father_name: "Ahmed Ali",
        class_name: "Class 1",
        section: "A",
        student_type: "regular",
        fee_exempt: "no",
        status: "active",
        admission_date: "2024-03-01",
      },
      {
        gr_number: "1002",
        student_name: "Fatima Khan",
        father_name: "Imran Khan",
        class_name: "Class 1",
        section: "B",
        student_type: "orphan",
        fee_exempt: "yes",
        status: "active",
        admission_date: "2024-03-10",
      },
      {
        gr_number: "1003",
        student_name: "Bilal Hussain",
        father_name: "Hussain Shah",
        class_name: "Class 2",
        section: "A",
        student_type: "regular",
        fee_exempt: "no",
        status: "active",
        admission_date: "2024-03-15",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    // Set auto column widths
    worksheet["!cols"] = [
      { wch: 12 }, // gr_number
      { wch: 20 }, // student_name
      { wch: 20 }, // father_name
      { wch: 14 }, // class_name
      { wch: 10 }, // section
      { wch: 14 }, // student_type
      { wch: 12 }, // fee_exempt
      { wch: 12 }, // status
      { wch: 16 }, // admission_date
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Students");
    XLSX.writeFile(workbook, "student_import_template.xlsx");
  };

  // File parsing logic
  const processExcelFile = async (file: File) => {
    try {
      setFileName(file.name);
      setFileSize((file.size / 1024).toFixed(1) + " KB");
      setUploadFinished(false);

      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, {
        type: "array",
        cellDates: true,
      });

      setSheetNames(workbook.SheetNames);
      const firstSheet = workbook.SheetNames[0] || "";
      setSelectedSheet(firstSheet);

      parseSheet(workbook, firstSheet);
    } catch (error: any) {
      alert("Error reading Excel file: " + error.message);
    }
  };

  const parseSheet = (workbook: XLSX.WorkBook, sheetName: string) => {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) return;

    // Convert sheet to json
    const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, {
      defval: "",
    });

    const parsedRows: ParsedRow[] = rawData.map((rawRow, idx) => {
      const mapped = mapExcelRow(rawRow);
      const errors: string[] = [];

      const gr_number = mapped.gr_number !== undefined ? String(mapped.gr_number).trim() : "";
      const student_name = mapped.student_name ? String(mapped.student_name).trim() : "";
      const father_name = mapped.father_name ? String(mapped.father_name).trim() : "";
      const class_name = mapped.class_name ? String(mapped.class_name).trim() : "";
      const section = mapped.section ? String(mapped.section).trim() : "A";
      const student_type = mapped.student_type ? String(mapped.student_type).trim() : "regular";
      const fee_exempt = parseBooleanValue(mapped.fee_exempt);
      const status = mapped.status ? String(mapped.status).trim() : "active";
      const admission_date = formatDateValue(mapped.admission_date);

      if (!gr_number) errors.push("GR Number is required");
      if (!student_name) errors.push("Student Name is required");
      if (!father_name) errors.push("Father Name is required");
      if (!class_name) errors.push("Class Name is required");

      return {
        id: `row-${idx + 1}-${Date.now()}`,
        gr_number,
        student_name,
        father_name,
        class_name,
        section,
        student_type,
        fee_exempt,
        status,
        admission_date,
        isValid: errors.length === 0,
        errors,
        uploadStatus: "idle",
      };
    });

    setRows(parsedRows);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      processExcelFile(files[0]);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      processExcelFile(files[0]);
    }
  };

  // Update a row's upload state
  const updateRowStatus = (
    rowId: string,
    status: "idle" | "uploading" | "success" | "skipped" | "error",
    message?: string,
    actionTaken?: "created" | "updated" | "skipped"
  ) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? {
              ...r,
              uploadStatus: status,
              uploadMessage: message,
              actionTaken,
            }
          : r
      )
    );
  };

  // Sequential one-by-one upload loop
  const startSequentialUpload = async (onlyFailed: boolean = false) => {
    setIsUploading(true);
    setIsPaused(false);
    setUploadFinished(false);
    cancelRef.current = false;
    pauseRef.current = false;

    const currentList = [...rowsRef.current];

    for (let i = 0; i < currentList.length; i++) {
      if (cancelRef.current) break;

      while (pauseRef.current) {
        await new Promise((r) => setTimeout(r, 200));
        if (cancelRef.current) break;
      }
      if (cancelRef.current) break;

      const row = currentList[i];

      // If only retrying failed, skip completed/skipped
      if (onlyFailed && (row.uploadStatus === "success" || row.uploadStatus === "skipped")) {
        continue;
      }

      // If already uploaded or skipped and not retrying failed, skip
      if (!onlyFailed && (row.uploadStatus === "success" || row.uploadStatus === "skipped")) {
        continue;
      }

      // If row has validation errors
      if (!row.isValid) {
        updateRowStatus(row.id, "error", row.errors.join(", "));
        continue;
      }

      // Mark row as currently uploading
      setCurrentRowIndex(i);
      updateRowStatus(row.id, "uploading", "Sending to backend...");

      const payload: StudentPayload = {
        gr_number: row.gr_number,
        student_name: row.student_name,
        father_name: row.father_name,
        class_name: row.class_name,
        section: row.section,
        student_type: row.student_type,
        fee_exempt: row.fee_exempt,
        status: row.status,
        admission_date: row.admission_date || null,
      };

      try {
        const result = await sendStudentApi(payload);

        if (result.success) {
          if (result.action === "skipped" || result.skipped || result.isDuplicate) {
            // Duplicate detected by backend: marked as skipped, moving to next data smoothly
            updateRowStatus(row.id, "skipped", result.message, "skipped");
          } else {
            updateRowStatus(row.id, "success", result.message, result.action);
          }
        } else {
          updateRowStatus(
            row.id,
            "error",
            result.message || result.error || "Failed to save"
          );
        }
      } catch (err: any) {
        updateRowStatus(row.id, "error", err.message || "Network error");
      }

      // Brief delay (100ms) between records for smooth UX and gentle server rate
      await new Promise((r) => setTimeout(r, 100));
    }

    setIsUploading(false);
    setUploadFinished(true);
  };

  const handlePause = () => {
    pauseRef.current = true;
    setIsPaused(true);
  };

  const handleResume = () => {
    pauseRef.current = false;
    setIsPaused(false);
  };

  const handleCancel = () => {
    cancelRef.current = true;
    pauseRef.current = false;
    setIsUploading(false);
    setIsPaused(false);
  };

  // Metrics calculation
  const totalRows = rows.length;
  const validRows = rows.filter((r) => r.isValid).length;
  const invalidRows = totalRows - validRows;
  const successCount = rows.filter((r) => r.uploadStatus === "success").length;
  const skippedCount = rows.filter((r) => r.uploadStatus === "skipped").length;
  const errorCount = rows.filter((r) => r.uploadStatus === "error").length;
  const pendingCount = rows.filter(
    (r) => r.uploadStatus === "idle" || r.uploadStatus === "uploading"
  ).length;

  const progressPercent =
    totalRows > 0 ? Math.round(((successCount + skippedCount + errorCount) / totalRows) * 100) : 0;

  // Filtered rows for the preview table
  const filteredRows = rows.filter((r) => {
    if (!searchFilter) return true;
    const term = searchFilter.toLowerCase();
    return (
      r.gr_number.toLowerCase().includes(term) ||
      r.student_name.toLowerCase().includes(term) ||
      r.father_name.toLowerCase().includes(term) ||
      r.class_name.toLowerCase().includes(term)
    );
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-zinc-100 to-emerald-50/30 text-slate-900">
      {/* Top Navigation Bar */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white font-bold shadow-md shadow-emerald-500/20">
              AH
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-tight">
                Abdullah Haroon School
              </h1>
              <p className="text-xs text-slate-500">Student Excel Data Management Portal</p>
            </div>
          </div>

          {/* Quick Switcher & Tab Selector */}
          <div className="flex items-center gap-3">
            <Link
              href="/fee-upload"
              className="text-xs font-semibold text-slate-600 hover:text-indigo-700 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-all flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              Switch to Fee Structure
            </Link>

            <div className="flex bg-slate-100 p-1 rounded-xl text-sm font-medium">
            <button
              onClick={() => setActiveTab("upload")}
              className={`px-4 py-1.5 rounded-lg transition-all flex items-center gap-2 ${
                activeTab === "upload"
                  ? "bg-white text-emerald-700 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              Upload Excel Sheet
            </button>
            <button
              onClick={() => setActiveTab("database")}
              className={`px-4 py-1.5 rounded-lg transition-all flex items-center gap-2 ${
                activeTab === "database"
                  ? "bg-white text-emerald-700 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2 1.5 3 3.5 3h9c2 0 3.5-1 3.5-3V7c0-2-1.5-3-3.5-3h-9C5.5 4 4 5 4 7zM4 7c0 2 1.5 3 3.5 3h9c2 0 3.5-1 3.5-3M4 12c0 2 1.5 3 3.5 3h9c2 0 3.5-1 3.5-3" />
              </svg>
              Database Records
            </button>
          </div>
        </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "upload" ? (
          <div className="space-y-6">
            {/* Header info & Template download card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60 mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Excel Data Pipeline
                </span>
                <h2 className="text-xl font-bold text-slate-900">
                  Import Students From Excel Sheet
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                  Upload an Excel file (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded text-slate-700">.xlsx, .xls, .csv</code>) containing student details. The data will be extracted and sent sequentially (one by one) to the backend database route.
                </p>
              </div>

              <button
                onClick={handleDownloadTemplate}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold transition-all shadow-xs hover:shadow-sm shrink-0"
              >
                <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download Sample Template
              </button>
            </div>

            {/* Expected Columns Reference Badge Pill */}
            <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/60 text-xs text-slate-600">
              <span className="font-semibold text-slate-800 mr-2">Expected Columns:</span>
              {[
                "gr_number",
                "student_name",
                "father_name",
                "class_name",
                "section",
                "student_type",
                "fee_exempt",
                "status",
                "admission_date",
              ].map((col) => (
                <span
                  key={col}
                  className="inline-block bg-white text-slate-700 px-2 py-0.5 rounded border border-slate-200 font-mono text-[11px] mr-1.5 mb-1"
                >
                  {col}
                </span>
              ))}
            </div>

            {/* Drag & Drop File Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                isDragging
                  ? "border-emerald-500 bg-emerald-50/40 scale-[1.005]"
                  : "border-slate-300 hover:border-emerald-400 bg-white hover:bg-slate-50/50"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileInputChange}
                className="hidden"
              />

              <div className="flex flex-col items-center">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center mb-3 shadow-inner">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>

                <p className="text-base font-semibold text-slate-800">
                  {fileName ? (
                    <span className="text-emerald-700 font-bold">{fileName}</span>
                  ) : (
                    "Choose an Excel file or drag & drop here"
                  )}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Supports Microsoft Excel (.xlsx, .xls) and CSV (.csv) format
                </p>

                {fileName && (
                  <span className="mt-3 text-xs font-medium text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                    {fileSize} • {rows.length} students detected
                  </span>
                )}
              </div>
            </div>

            {/* Extracted Data Section */}
            {rows.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                {/* Stats & Control Panel */}
                <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Stats Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <div className="text-xs text-slate-500 font-medium">Total Rows</div>
                      <div className="text-xl font-bold text-slate-900">{totalRows}</div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <div className="text-xs text-emerald-600 font-medium">Saved / New</div>
                      <div className="text-xl font-bold text-emerald-600">{successCount}</div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <div className="text-xs text-amber-600 font-medium">Skipped (Duplicate)</div>
                      <div className="text-xl font-bold text-amber-600">{skippedCount}</div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <div className="text-xs text-rose-600 font-medium">Errors / Failed</div>
                      <div className="text-xl font-bold text-rose-600">{errorCount}</div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <div className="text-xs text-slate-600 font-medium">Pending</div>
                      <div className="text-xl font-bold text-slate-700">{pendingCount}</div>
                    </div>
                  </div>

                  {/* Actions Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {!isUploading ? (
                      <>
                        <button
                          onClick={() => startSequentialUpload(false)}
                          disabled={totalRows === 0}
                          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 disabled:opacity-50"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                          Upload to Database (One by One)
                        </button>

                        {errorCount > 0 && (
                          <button
                            onClick={() => startSequentialUpload(true)}
                            className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-sm font-semibold transition-all"
                          >
                            Retry Failed ({errorCount})
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {!isPaused ? (
                          <button
                            onClick={handlePause}
                            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-semibold transition-all flex items-center gap-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Pause
                          </button>
                        ) : (
                          <button
                            onClick={handleResume}
                            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-all flex items-center gap-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Resume
                          </button>
                        )}

                        <button
                          onClick={handleCancel}
                          className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-sm font-semibold transition-all"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Progress Bar (during or after upload) */}
                {(isUploading || uploadFinished) && (
                  <div className="p-4 bg-slate-50 border-b border-slate-200">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <span className="flex items-center gap-2">
                        {isUploading && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                        )}
                        {isUploading
                          ? `Uploading student ${currentRowIndex + 1} of ${totalRows}...`
                          : "Upload process finished."}
                      </span>
                      <span className="font-bold">{progressPercent}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {/* Search & Filter Header inside table */}
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-slate-800">
                    Extracted Data Preview ({filteredRows.length} rows)
                  </div>
                  <div className="relative w-full sm:w-64">
                    <input
                      type="text"
                      placeholder="Search preview..."
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                    />
                    <svg
                      className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-600 font-semibold z-10">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">GR Number</th>
                        <th className="py-2.5 px-3">Student Name</th>
                        <th className="py-2.5 px-3">Father Name</th>
                        <th className="py-2.5 px-3">Class</th>
                        <th className="py-2.5 px-3">Section</th>
                        <th className="py-2.5 px-3">Type</th>
                        <th className="py-2.5 px-3">Fee Exempt</th>
                        <th className="py-2.5 px-3">Adm Date</th>
                        <th className="py-2.5 px-3">Backend Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRows.map((r, index) => (
                        <tr
                          key={r.id}
                          className={`hover:bg-slate-50/70 transition-colors ${
                            r.uploadStatus === "uploading"
                              ? "bg-emerald-50/50"
                              : r.uploadStatus === "error"
                              ? "bg-rose-50/30"
                              : ""
                          }`}
                        >
                          <td className="py-2 px-3 text-slate-400">{index + 1}</td>
                          <td className="py-2 px-3">
                            {r.uploadStatus === "idle" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600">
                                Pending
                              </span>
                            )}
                            {r.uploadStatus === "uploading" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-spin"></span>
                                Sending
                              </span>
                            )}
                            {r.uploadStatus === "success" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                ✓ Saved
                              </span>
                            )}
                            {r.uploadStatus === "skipped" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200" title="Duplicate record skipped">
                                ↷ Skipped
                              </span>
                            )}
                            {r.uploadStatus === "error" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                ✗ Error
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 font-mono font-semibold text-slate-800">
                            {r.gr_number || <span className="text-rose-500 italic">Missing</span>}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-900">
                            {r.student_name || <span className="text-rose-500 italic">Missing</span>}
                          </td>
                          <td className="py-2 px-3 text-slate-700">
                            {r.father_name || <span className="text-rose-500 italic">Missing</span>}
                          </td>
                          <td className="py-2 px-3 text-slate-800 font-medium">
                            {r.class_name || <span className="text-rose-500 italic">Missing</span>}
                          </td>
                          <td className="py-2 px-3 text-slate-600">{r.section}</td>
                          <td className="py-2 px-3">
                            <span className="capitalize px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                              {r.student_type}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            {r.fee_exempt ? (
                              <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                Yes
                              </span>
                            ) : (
                              <span className="text-slate-500">No</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-600 font-mono text-[11px]">
                            {r.admission_date || "—"}
                          </td>
                          <td className="py-2 px-3 text-[11px] text-slate-500 max-w-xs truncate">
                            {r.uploadMessage || (r.isValid ? "Ready" : r.errors.join(", "))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Database Tab: Show records currently saved in MongoDB */
          <div className="space-y-6">
            {/* Header & Stats */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Database Records (MongoDB)
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Students organized and stored securely in the school database.
                </p>
              </div>

              <button
                onClick={() => fetchDatabaseStudents(1, dbSearch)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-all self-start md:self-auto"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh Database
              </button>
            </div>

            {/* Quick Stats Banner */}
            {dbStats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="text-xs font-medium text-slate-500">Total Enrolled</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{dbStats.total}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="text-xs font-medium text-emerald-600">Active Students</div>
                  <div className="text-2xl font-bold text-emerald-600 mt-1">{dbStats.active}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="text-xs font-medium text-teal-600">Fee Exempted</div>
                  <div className="text-2xl font-bold text-teal-600 mt-1">{dbStats.feeExempt}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="text-xs font-medium text-indigo-600">Total Classes</div>
                  <div className="text-2xl font-bold text-indigo-600 mt-1">{dbStats.totalClasses}</div>
                </div>
              </div>
            )}

            {/* Search Input */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Search by student name, GR number, or father's name..."
                  value={dbSearch}
                  onChange={(e) => setDbSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") fetchDatabaseStudents(1, dbSearch);
                  }}
                  className="w-full text-sm pl-9 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50/50"
                />
                <svg
                  className="w-4 h-4 text-slate-400 absolute left-3 top-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <button
                onClick={() => fetchDatabaseStudents(1, dbSearch)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-all shadow-xs"
              >
                Search
              </button>
            </div>

            {/* Database Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-3 px-4">GR Number</th>
                      <th className="py-3 px-4">Student Name</th>
                      <th className="py-3 px-4">Father Name</th>
                      <th className="py-3 px-4">Class</th>
                      <th className="py-3 px-4">Section</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Fee Exempt</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Admission Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dbLoading ? (
                      <tr>
                        <td colSpan={9} className="text-center py-8 text-slate-500">
                          <div className="inline-block w-5 h-5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mr-2"></div>
                          Loading students from database...
                        </td>
                      </tr>
                    ) : dbStudents.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center py-10 text-slate-500">
                          No student records found in database. Upload an Excel file to get started!
                        </td>
                      </tr>
                    ) : (
                      dbStudents.map((st) => (
                        <tr key={st._id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2.5 px-4 font-mono font-bold text-slate-900">
                            {st.gr_number}
                          </td>
                          <td className="py-2.5 px-4 font-semibold text-slate-900">
                            {st.student_name}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">{st.father_name}</td>
                          <td className="py-2.5 px-4 font-medium text-slate-800">{st.class_name}</td>
                          <td className="py-2.5 px-4 text-slate-600">{st.section || "A"}</td>
                          <td className="py-2.5 px-4">
                            <span className="capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                              {st.student_type || "regular"}
                            </span>
                          </td>
                          <td className="py-2.5 px-4">
                            {st.fee_exempt ? (
                              <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                Yes
                              </span>
                            ) : (
                              <span className="text-slate-500">No</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize ${
                                st.status === "active"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {st.status || "active"}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 font-mono text-[11px]">
                            {st.admission_date
                              ? new Date(st.admission_date).toISOString().split("T")[0]
                              : "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {dbTotal > 20 && (
                <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span>
                    Showing {dbStudents.length} of {dbTotal} students
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => fetchDatabaseStudents(dbPage - 1, dbSearch)}
                      disabled={dbPage <= 1}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="px-2 py-1 font-semibold">{dbPage}</span>
                    <button
                      onClick={() => fetchDatabaseStudents(dbPage + 1, dbSearch)}
                      disabled={dbPage * 20 >= dbTotal}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
