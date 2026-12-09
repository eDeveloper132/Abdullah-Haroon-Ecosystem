"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import type { ParsedStudentRow, StudentPayload } from "../../../types/student";
import { parseStudentWorksheet, downloadStudentTemplate } from "../../../utils/excelParser";
import { uploadStudentApi } from "../../../services/api/studentApi";
import { PageHeader } from "../../../components/common/PageHeader";
import { StudentDropzone } from "../../../components/student-upload/StudentDropzone";
import { StudentStatsPanel } from "../../../components/student-upload/StudentStatsPanel";
import { StudentActionButtons } from "../../../components/student-upload/StudentActionButtons";
import { StudentPreviewTable } from "../../../components/student-upload/StudentPreviewTable";
import { ManualStudentForm } from "../../../components/student-upload/ManualStudentForm";
import { StudentPasteImport } from "../../../components/student-upload/StudentPasteImport";

type UploadMethod = "excel" | "manual" | "paste";

export default function StudentUploadPage() {
  const [uploadMethod, setUploadMethod] = useState<UploadMethod>("excel");
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<string>("");
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [rows, setRows] = useState<ParsedStudentRow[]>([]);
  const [searchFilter, setSearchFilter] = useState<string>("");
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Upload execution state
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [currentRowIndex, setCurrentRowIndex] = useState<number>(0);
  const [uploadFinished, setUploadFinished] = useState<boolean>(false);

  const cancelRef = useRef<boolean>(false);
  const pauseRef = useRef<boolean>(false);
  const workbookRef = useRef<XLSX.WorkBook | null>(null);
  const rowsRef = useRef<ParsedStudentRow[]>([]);
  rowsRef.current = rows;

  useEffect(() => {
    return () => {
      cancelRef.current = true;
    };
  }, []);

  const processExcelFile = async (file: File) => {
    try {
      if (file.size > 5 * 1024 * 1024) {
        alert("Excel file exceeds maximum allowed size (5 MB).");
        return;
      }
      setFileName(file.name);
      setFileSize((file.size / 1024).toFixed(1) + " KB");
      setUploadFinished(false);

      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: "array", cellDates: true });
      workbookRef.current = workbook;

      setSheetNames(workbook.SheetNames);
      const firstSheet = workbook.SheetNames[0] || "";
      setSelectedSheet(firstSheet);

      const parsed = parseStudentWorksheet(workbook.Sheets[firstSheet]);
      setRows(parsed);
    } catch (error: any) {
      alert("Error reading Excel file: " + error.message);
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
        r.id === rowId ? { ...r, uploadStatus: status, uploadMessage: message, actionTaken } : r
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

    const currentRows = rowsRef.current;
    const startIndex = onlyFailed ? 0 : 0;

    for (let i = startIndex; i < currentRows.length; i++) {
      if (cancelRef.current) break;

      while (pauseRef.current) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        if (cancelRef.current) break;
      }

      if (cancelRef.current) break;

      const row = rowsRef.current[i];
      if (!row) continue;

      if (onlyFailed && row.uploadStatus !== "error") {
        continue;
      }

      if (!onlyFailed && (row.uploadStatus === "success" || row.uploadStatus === "skipped")) {
        continue;
      }

      setCurrentRowIndex(i);

      if (!row.isValid) {
        updateRowStatus(row.id, "error", row.errors.join(", "));
        continue;
      }

      updateRowStatus(row.id, "uploading", "Saving student record...");

      const payload: StudentPayload = {
        gr_number: row.gr_number,
        student_name: row.student_name,
        father_name: row.father_name,
        class_name: row.class_name,
        section: row.section || "",
        student_type: row.student_type || "Regular",
        monthly_fee: row.student_type?.toLowerCase() === "orphanage" ? 0 : Number(row.monthly_fee) || 0,
        fee_exempt: row.student_type?.toLowerCase() === "orphanage" ? true : row.fee_exempt,
        status: row.status || "Active",
        admission_date: row.admission_date,
      };

      try {
        const response = await uploadStudentApi(payload);

        if (response.success) {
          if (response.action === "skipped" || response.skipped) {
            updateRowStatus(row.id, "skipped", response.message || "Duplicate skipped", "skipped");
          } else {
            updateRowStatus(row.id, "success", response.message || "Student record saved", "created");
          }
        } else {
          updateRowStatus(row.id, "error", response.message || "Failed to save");
        }
      } catch (err: any) {
        updateRowStatus(row.id, "error", err.message || "Network request failed");
      }

      await new Promise((resolve) => setTimeout(resolve, 80));
    }

    setIsUploading(false);
    setIsPaused(false);
    if (!cancelRef.current) {
      setUploadFinished(true);
    }
  };

  const totalRows = rows.length;
  const successCount = rows.filter((r) => r.uploadStatus === "success").length;
  const skippedCount = rows.filter((r) => r.uploadStatus === "skipped").length;
  const errorCount = rows.filter((r) => r.uploadStatus === "error").length;
  const pendingCount = totalRows - successCount - skippedCount - errorCount;
  const processedCount = successCount + skippedCount + errorCount;
  const progressPercent = totalRows > 0 ? Math.round((processedCount / totalRows) * 100) : 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="Student Admissions Upload Portal"
        subtitle="Choose your preferred upload option to add students to the school system."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Students", href: "/students" },
          { label: "Upload" },
        ]}
        actions={
          <>
            <button
              onClick={downloadStudentTemplate}
              className="w-full sm:w-auto px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition-all shadow-2xs flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Download Sample Excel</span>
            </button>

            <Link
              href="/students"
              className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <span>View All Students</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>
          </>
        }
      />

        {/* Upload Method Selector Tabs */}
        <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs inline-flex flex-wrap gap-1">
          <button
            onClick={() => setUploadMethod("excel")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              uploadMethod === "excel"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Option 1: Excel File Upload
          </button>

          <button
            onClick={() => setUploadMethod("manual")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              uploadMethod === "manual"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Option 2: Single Student Manual Entry
          </button>

          <button
            onClick={() => setUploadMethod("paste")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              uploadMethod === "paste"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
            </svg>
            Option 3: Paste Spreadsheet Data
          </button>
        </div>

        {/* Option 1: Excel File Upload */}
        {uploadMethod === "excel" && (
          <div className="space-y-6">
            <StudentDropzone
              fileName={fileName}
              fileSize={fileSize}
              totalRows={totalRows}
              sheetNames={sheetNames}
              selectedSheet={selectedSheet}
              isDragging={isDragging}
              onFileSelected={processExcelFile}
              onSheetChanged={(sheet) => {
                setSelectedSheet(sheet);
                setUploadFinished(false);
                if (workbookRef.current && workbookRef.current.Sheets[sheet]) {
                  setRows(parseStudentWorksheet(workbookRef.current.Sheets[sheet]));
                }
              }}
              setIsDragging={setIsDragging}
            />

            {rows.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <StudentStatsPanel
                    totalRows={totalRows}
                    successCount={successCount}
                    skippedCount={skippedCount}
                    errorCount={errorCount}
                    pendingCount={pendingCount}
                    isUploading={isUploading}
                    currentRowIndex={currentRowIndex}
                    uploadFinished={uploadFinished}
                    progressPercent={progressPercent}
                  />

                  <StudentActionButtons
                    isUploading={isUploading}
                    isPaused={isPaused}
                    totalRows={totalRows}
                    errorCount={errorCount}
                    onStartUpload={startSequentialUpload}
                    onPause={() => {
                      pauseRef.current = true;
                      setIsPaused(true);
                    }}
                    onResume={() => {
                      pauseRef.current = false;
                      setIsPaused(false);
                    }}
                    onCancel={() => {
                      cancelRef.current = true;
                      pauseRef.current = false;
                      setIsUploading(false);
                      setIsPaused(false);
                    }}
                  />
                </div>

                <StudentPreviewTable
                  rows={rows}
                  searchFilter={searchFilter}
                  currentRowIndex={currentRowIndex}
                  isUploading={isUploading}
                  onSearchChange={setSearchFilter}
                />
              </div>
            )}
          </div>
        )}

        {/* Option 2: Single Student Manual Entry */}
        {uploadMethod === "manual" && (
          <ManualStudentForm />
        )}

        {/* Option 3: Paste Data from Spreadsheet */}
        {uploadMethod === "paste" && (
          <div className="space-y-6">
            <StudentPasteImport
              onParsedRows={(parsedRows, sourceName) => {
                setRows(parsedRows);
                setFileName(sourceName);
                setFileSize(`${parsedRows.length} rows`);
                setUploadMethod("excel"); // Switch to preview & upload queue
              }}
            />
          </div>
        )}
      </main>
  );
}
