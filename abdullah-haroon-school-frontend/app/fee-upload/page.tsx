"use client";

import React, { useState, useRef, useEffect, ChangeEvent, DragEvent } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  sendFeeApi,
  getFeeStructuresApi,
  getFeeStatsApi,
  FeePayload,
  FeeStructureRecord,
} from "../../controllers/api/dataApiHandling";

interface ParsedFeeRow {
  id: string;
  class_name: string;
  monthly_tuition_fee: number;
  admission_fee: number;
  due_day_of_month: number;
  late_fee_amount: number;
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

const normalizeKey = (key: string): string => {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
};

const parseNumberValue = (val: any, fallback: number = 0): number => {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "number") return isNaN(val) ? fallback : val;
  if (typeof val === "string") {
    const clean = val.replace(/[^0-9.-]/g, "").trim();
    if (!clean) return fallback;
    const num = parseFloat(clean);
    return isNaN(num) ? fallback : num;
  }
  return fallback;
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

const mapExcelFeeRow = (rawRow: Record<string, any>) => {
  const normalized: Record<string, any> = {};
  for (const [k, v] of Object.entries(rawRow)) {
    const clean = normalizeKey(k);
    if (["classname", "class", "grade", "standard"].includes(clean)) {
      normalized.class_name = v;
    } else if (
      [
        "monthlytuitionfee",
        "monthlyfee",
        "tuitionfee",
        "monthlytuition",
        "tuition",
        "fee",
      ].includes(clean)
    ) {
      normalized.monthly_tuition_fee = v;
    } else if (
      [
        "admissionfee",
        "admissioncharges",
        "admission",
        "admfare",
        "regfee",
      ].includes(clean)
    ) {
      normalized.admission_fee = v;
    } else if (
      [
        "duedayofmonth",
        "dueday",
        "duedate",
        "lastday",
        "paymentdue",
      ].includes(clean)
    ) {
      normalized.due_day_of_month = v;
    } else if (
      [
        "latefeeamount",
        "latefee",
        "latefine",
        "fine",
        "penalty",
      ].includes(clean)
    ) {
      normalized.late_fee_amount = v;
    } else if (["studenttype", "type", "category"].includes(clean)) {
      normalized.student_type = v;
    } else if (["feeexempt", "exempt", "feeexemption"].includes(clean)) {
      normalized.fee_exempt = v;
    } else if (["status"].includes(clean)) {
      normalized.status = v;
    } else if (["admissiondate", "date"].includes(clean)) {
      normalized.admission_date = v;
    } else {
      if (k === "class_name") normalized.class_name = v;
      if (k === "monthly_tuition_fee") normalized.monthly_tuition_fee = v;
      if (k === "admission_fee") normalized.admission_fee = v;
      if (k === "due_day_of_month") normalized.due_day_of_month = v;
      if (k === "late_fee_amount") normalized.late_fee_amount = v;
      if (k === "student_type") normalized.student_type = v;
      if (k === "fee_exempt") normalized.fee_exempt = v;
      if (k === "status") normalized.status = v;
      if (k === "admission_date") normalized.admission_date = v;
    }
  }
  return normalized;
};

export default function FeeUploadPage() {
  const [activeTab, setActiveTab] = useState<"upload" | "database">("upload");
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<string>("");
  const [rows, setRows] = useState<ParsedFeeRow[]>([]);
  const [searchFilter, setSearchFilter] = useState<string>("");

  // Upload state
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [currentRowIndex, setCurrentRowIndex] = useState<number>(0);
  const [uploadFinished, setUploadFinished] = useState<boolean>(false);

  // Database records
  const [dbFees, setDbFees] = useState<FeeStructureRecord[]>([]);
  const [dbSearch, setDbSearch] = useState<string>("");
  const [dbLoading, setDbLoading] = useState<boolean>(false);
  const [dbStats, setDbStats] = useState<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef<boolean>(false);
  const pauseRef = useRef<boolean>(false);
  const rowsRef = useRef<ParsedFeeRow[]>([]);
  rowsRef.current = rows;

  const [isDragging, setIsDragging] = useState<boolean>(false);

  useEffect(() => {
    if (activeTab === "database") {
      fetchDatabaseFees(dbSearch);
      fetchStats();
    }
  }, [activeTab]);

  const fetchStats = async () => {
    const res = await getFeeStatsApi();
    if (res.success && res.stats) {
      setDbStats(res.stats);
    }
  };

  const fetchDatabaseFees = async (q: string) => {
    setDbLoading(true);
    const res = await getFeeStructuresApi({ q });
    if (res.success) {
      setDbFees(res.data);
    }
    setDbLoading(false);
  };

  // Download Sample Fee Template
  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        class_name: "Nursery",
        monthly_tuition_fee: 1500,
        admission_fee: 3000,
        due_day_of_month: 10,
        late_fee_amount: 200,
        student_type: "regular",
        fee_exempt: "no",
        status: "active",
        admission_date: "2024-03-01",
      },
      {
        class_name: "KG",
        monthly_tuition_fee: 1600,
        admission_fee: 3000,
        due_day_of_month: 10,
        late_fee_amount: 200,
        student_type: "regular",
        fee_exempt: "no",
        status: "active",
        admission_date: "2024-03-01",
      },
      {
        class_name: "Class 1",
        monthly_tuition_fee: 1800,
        admission_fee: 3500,
        due_day_of_month: 10,
        late_fee_amount: 200,
        student_type: "regular",
        fee_exempt: "no",
        status: "active",
        admission_date: "2024-03-01",
      },
      {
        class_name: "Class 2",
        monthly_tuition_fee: 1800,
        admission_fee: 3500,
        due_day_of_month: 10,
        late_fee_amount: 200,
        student_type: "regular",
        fee_exempt: "no",
        status: "active",
        admission_date: "2024-03-01",
      },
      {
        class_name: "Class 3",
        monthly_tuition_fee: 2000,
        admission_fee: 4000,
        due_day_of_month: 10,
        late_fee_amount: 250,
        student_type: "regular",
        fee_exempt: "no",
        status: "active",
        admission_date: "2024-03-01",
      },
      {
        class_name: "Class 4",
        monthly_tuition_fee: 2000,
        admission_fee: 4000,
        due_day_of_month: 10,
        late_fee_amount: 250,
        student_type: "regular",
        fee_exempt: "no",
        status: "active",
        admission_date: "2024-03-01",
      },
      {
        class_name: "Class 5",
        monthly_tuition_fee: 2200,
        admission_fee: 4000,
        due_day_of_month: 10,
        late_fee_amount: 250,
        student_type: "regular",
        fee_exempt: "no",
        status: "active",
        admission_date: "2024-03-01",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    worksheet["!cols"] = [
      { wch: 16 }, // class_name
      { wch: 20 }, // monthly_tuition_fee
      { wch: 18 }, // admission_fee
      { wch: 18 }, // due_day_of_month
      { wch: 18 }, // late_fee_amount
      { wch: 14 }, // student_type
      { wch: 12 }, // fee_exempt
      { wch: 12 }, // status
      { wch: 16 }, // admission_date
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "FeeStructure");
    XLSX.writeFile(workbook, "school_fee_structure_template.xlsx");
  };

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

      const firstSheet = workbook.SheetNames[0] || "";
      const sheet = workbook.Sheets[firstSheet];
      if (!sheet) return;

      const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, {
        defval: "",
      });

      const parsedRows: ParsedFeeRow[] = rawData.map((rawRow, idx) => {
        const mapped = mapExcelFeeRow(rawRow);
        const errors: string[] = [];

        const class_name = mapped.class_name ? String(mapped.class_name).trim() : "";
        const monthly_tuition_fee = parseNumberValue(mapped.monthly_tuition_fee, 0);
        const admission_fee = parseNumberValue(mapped.admission_fee, 0);

        let due_day_of_month = Math.round(parseNumberValue(mapped.due_day_of_month, 10));
        if (due_day_of_month < 1 || due_day_of_month > 31) due_day_of_month = 10;

        const late_fee_amount = parseNumberValue(mapped.late_fee_amount, 0);
        const student_type = mapped.student_type ? String(mapped.student_type).trim() : "regular";
        const fee_exempt = parseBooleanValue(mapped.fee_exempt);
        const status = mapped.status ? String(mapped.status).trim() : "active";
        const admission_date = formatDateValue(mapped.admission_date);

        if (!class_name) errors.push("Class name is required");

        return {
          id: `fee-row-${idx + 1}-${Date.now()}`,
          class_name,
          monthly_tuition_fee,
          admission_fee,
          due_day_of_month,
          late_fee_amount,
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
    } catch (error: any) {
      alert("Error reading fee Excel file: " + error.message);
    }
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

  // One-by-one sequential upload engine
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

      if (onlyFailed && (row.uploadStatus === "success" || row.uploadStatus === "skipped")) continue;
      if (!onlyFailed && (row.uploadStatus === "success" || row.uploadStatus === "skipped")) continue;

      if (!row.isValid) {
        updateRowStatus(row.id, "error", row.errors.join(", "));
        continue;
      }

      setCurrentRowIndex(i);
      updateRowStatus(row.id, "uploading", "Sending to backend...");

      const payload: FeePayload = {
        class_name: row.class_name,
        monthly_tuition_fee: row.monthly_tuition_fee,
        admission_fee: row.admission_fee,
        due_day_of_month: row.due_day_of_month,
        late_fee_amount: row.late_fee_amount,
        student_type: row.student_type,
        fee_exempt: row.fee_exempt,
        status: row.status,
        admission_date: row.admission_date || null,
      };

      try {
        const result = await sendFeeApi(payload);

        if (result.success) {
          if (result.action === "skipped" || result.skipped || result.isDuplicate) {
            updateRowStatus(row.id, "skipped", result.message, "skipped");
          } else {
            updateRowStatus(row.id, "success", result.message, result.action);
          }
        } else {
          updateRowStatus(
            row.id,
            "error",
            result.message || result.error || "Failed to save fee"
          );
        }
      } catch (err: any) {
        updateRowStatus(row.id, "error", err.message || "Network error");
      }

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

  const totalRows = rows.length;
  const successCount = rows.filter((r) => r.uploadStatus === "success").length;
  const skippedCount = rows.filter((r) => r.uploadStatus === "skipped").length;
  const errorCount = rows.filter((r) => r.uploadStatus === "error").length;
  const pendingCount = rows.filter(
    (r) => r.uploadStatus === "idle" || r.uploadStatus === "uploading"
  ).length;

  const progressPercent =
    totalRows > 0 ? Math.round(((successCount + skippedCount + errorCount) / totalRows) * 100) : 0;

  const filteredRows = rows.filter((r) => {
    if (!searchFilter) return true;
    return r.class_name.toLowerCase().includes(searchFilter.toLowerCase());
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-zinc-100 to-indigo-50/30 text-slate-900">
      {/* Top Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 flex items-center justify-center text-white font-bold shadow-md shadow-indigo-500/20">
              AH
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-tight">
                Abdullah Haroon School
              </h1>
              <p className="text-xs text-slate-500">Class Fee Structure & Student Fee Portal</p>
            </div>
          </div>

          {/* Quick Portal Switcher & Tab Selector */}
          <div className="flex items-center gap-3">
            <Link
              href="/upload"
              className="text-xs font-semibold text-slate-600 hover:text-emerald-700 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-all flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              Switch to Student Admissions
            </Link>

            <div className="flex bg-slate-100 p-1 rounded-xl text-sm font-medium">
              <button
                onClick={() => setActiveTab("upload")}
                className={`px-4 py-1.5 rounded-lg transition-all flex items-center gap-2 ${
                  activeTab === "upload"
                    ? "bg-white text-indigo-700 shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Upload Fee Sheet
              </button>
              <button
                onClick={() => setActiveTab("database")}
                className={`px-4 py-1.5 rounded-lg transition-all flex items-center gap-2 ${
                  activeTab === "database"
                    ? "bg-white text-indigo-700 shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2 1.5 3 3.5 3h9c2 0 3.5-1 3.5-3V7c0-2-1.5-3-3.5-3h-9C5.5 4 4 5 4 7zM4 7c0 2 1.5 3 3.5 3h9c2 0 3.5-1 3.5-3M4 12c0 2 1.5 3 3.5 3h9c2 0 3.5-1 3.5-3" />
                </svg>
                Fee Records (Database)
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
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200/60 mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                  Class Fee Pipeline
                </span>
                <h2 className="text-xl font-bold text-slate-900">
                  Import Class Fee Structure From Excel
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                  Upload an Excel file (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded text-slate-700">.xlsx, .xls, .csv</code>) containing fee details. The records will be extracted and sent one by one to the backend database route to save in an organized manner.
                </p>
              </div>

              <button
                onClick={handleDownloadTemplate}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold transition-all shadow-xs hover:shadow-sm shrink-0"
              >
                <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download Sample Fee Template
              </button>
            </div>

            {/* Expected Columns Reference Badge Pill */}
            <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-200/60 text-xs text-slate-600">
              <span className="font-semibold text-slate-800 mr-2">Expected Columns:</span>
              {[
                "class_name",
                "monthly_tuition_fee",
                "admission_fee",
                "due_day_of_month",
                "late_fee_amount",
                "student_type (optional)",
                "fee_exempt (optional)",
                "status (optional)",
                "admission_date (optional)",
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
                  ? "border-indigo-500 bg-indigo-50/40 scale-[1.005]"
                  : "border-slate-300 hover:border-indigo-400 bg-white hover:bg-slate-50/50"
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
                <div className="w-14 h-14 rounded-2xl bg-indigo-100/70 text-indigo-700 flex items-center justify-center mb-3 shadow-inner">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>

                <p className="text-base font-semibold text-slate-800">
                  {fileName ? (
                    <span className="text-indigo-700 font-bold">{fileName}</span>
                  ) : (
                    "Choose Fee Excel file or drag & drop here"
                  )}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Supports Microsoft Excel (.xlsx, .xls) and CSV (.csv) format
                </p>

                {fileName && (
                  <span className="mt-3 text-xs font-medium text-indigo-800 bg-indigo-100 px-3 py-1 rounded-full">
                    {fileSize} • {rows.length} class fee structures detected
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
                      <div className="text-xs text-slate-500 font-medium">Total Classes</div>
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
                          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md shadow-indigo-600/20 flex items-center gap-2 disabled:opacity-50"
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
                            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-all flex items-center gap-2"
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

                {/* Progress Bar */}
                {(isUploading || uploadFinished) && (
                  <div className="p-4 bg-slate-50 border-b border-slate-200">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <span className="flex items-center gap-2">
                        {isUploading && (
                          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></span>
                        )}
                        {isUploading
                          ? `Uploading fee for class ${currentRowIndex + 1} of ${totalRows}...`
                          : "Upload process finished."}
                      </span>
                      <span className="font-bold">{progressPercent}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {/* Filter & Search */}
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-slate-800">
                    Extracted Fee Preview ({filteredRows.length} classes)
                  </div>
                  <div className="relative w-full sm:w-64">
                    <input
                      type="text"
                      placeholder="Search class..."
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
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
                        <th className="py-2.5 px-3">Class Name</th>
                        <th className="py-2.5 px-3">Monthly Tuition Fee</th>
                        <th className="py-2.5 px-3">Admission Fee</th>
                        <th className="py-2.5 px-3">Due Day of Month</th>
                        <th className="py-2.5 px-3">Late Fee (Fine)</th>
                        <th className="py-2.5 px-3">Student Type</th>
                        <th className="py-2.5 px-3">Backend Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRows.map((r, index) => (
                        <tr
                          key={r.id}
                          className={`hover:bg-slate-50/70 transition-colors ${
                            r.uploadStatus === "uploading"
                              ? "bg-indigo-50/50"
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
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-100 text-indigo-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-spin"></span>
                                Sending
                              </span>
                            )}
                            {r.uploadStatus === "success" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                ✓ Saved
                              </span>
                            )}
                            {r.uploadStatus === "skipped" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200" title="Duplicate fee structure skipped">
                                ↷ Skipped
                              </span>
                            )}
                            {r.uploadStatus === "error" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                ✗ Error
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-900">
                            {r.class_name || <span className="text-rose-500 italic">Missing</span>}
                          </td>
                          <td className="py-2 px-3 font-mono font-bold text-emerald-700">
                            Rs. {r.monthly_tuition_fee.toLocaleString()}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-800">
                            Rs. {r.admission_fee.toLocaleString()}
                          </td>
                          <td className="py-2 px-3 text-slate-700">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-medium">
                              {r.due_day_of_month}th of month
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono text-amber-700">
                            Rs. {r.late_fee_amount.toLocaleString()}
                          </td>
                          <td className="py-2 px-3">
                            <span className="capitalize px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                              {r.student_type}
                            </span>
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
          /* Database View Tab */
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Configured Class Fee Structures
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Active school fee schedules saved in MongoDB.
                </p>
              </div>

              <button
                onClick={() => fetchDatabaseFees(dbSearch)}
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
                  <div className="text-xs font-medium text-slate-500">Configured Classes</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{dbStats.totalClasses}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="text-xs font-medium text-indigo-600">Average Monthly Fee</div>
                  <div className="text-2xl font-bold text-indigo-600 mt-1">
                    Rs. {dbStats.avgMonthlyTuition.toLocaleString()}
                  </div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="text-xs font-medium text-emerald-600">Total Monthly Pool</div>
                  <div className="text-2xl font-bold text-emerald-600 mt-1">
                    Rs. {dbStats.totalMonthlyTuitionSum.toLocaleString()}
                  </div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="text-xs font-medium text-blue-600">Total Admission Sum</div>
                  <div className="text-2xl font-bold text-blue-600 mt-1">
                    Rs. {dbStats.totalAdmissionFeeSum.toLocaleString()}
                  </div>
                </div>
              </div>
            )}

            {/* Search */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Search by class name..."
                  value={dbSearch}
                  onChange={(e) => setDbSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") fetchDatabaseFees(dbSearch);
                  }}
                  className="w-full text-sm pl-9 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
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
                onClick={() => fetchDatabaseFees(dbSearch)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-all shadow-xs"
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
                      <th className="py-3 px-4">Class Name</th>
                      <th className="py-3 px-4">Monthly Tuition Fee</th>
                      <th className="py-3 px-4">Admission Fee</th>
                      <th className="py-3 px-4">Due Day of Month</th>
                      <th className="py-3 px-4">Late Fee Fine</th>
                      <th className="py-3 px-4">Student Category</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dbLoading ? (
                      <tr>
                        <td colSpan={7} className="text-center py-8 text-slate-500">
                          <div className="inline-block w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mr-2"></div>
                          Loading fee structures from database...
                        </td>
                      </tr>
                    ) : dbFees.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-10 text-slate-500">
                          No class fee structures configured yet. Upload an Excel fee sheet to get started!
                        </td>
                      </tr>
                    ) : (
                      dbFees.map((fee) => (
                        <tr key={fee._id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-900">{fee.class_name}</td>
                          <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                            Rs. {fee.monthly_tuition_fee.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-800">
                            Rs. {fee.admission_fee.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-medium">
                              {fee.due_day_of_month}th of month
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-amber-700">
                            Rs. {fee.late_fee_amount.toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <span className="capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                              {fee.student_type || "regular"}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 capitalize">
                              {fee.status || "active"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
