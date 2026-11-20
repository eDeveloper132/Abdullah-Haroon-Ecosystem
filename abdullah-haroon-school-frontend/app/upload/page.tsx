"use client";

import React, { useState, useEffect, useRef } from "react";
import * as XLSX from "xlsx";
import type { ParsedStudentRow, StudentRecord, StudentStatsData, StudentPayload } from "../../types/student";
import { parseStudentWorksheet } from "../../utils/excelParser";
import { uploadStudentApi, getStudentsApi, getStudentStatsApi, deleteStudentApi } from "../../services/api/studentApi";
import { Navbar } from "../../components/common/Navbar";
import { StudentDropzone } from "../../components/student-upload/StudentDropzone";
import { StudentStatsPanel } from "../../components/student-upload/StudentStatsPanel";
import { StudentActionButtons } from "../../components/student-upload/StudentActionButtons";
import { StudentPreviewTable } from "../../components/student-upload/StudentPreviewTable";
import { StudentDatabaseView } from "../../components/student-upload/StudentDatabaseView";

export default function ExcelUploadPage() {
  const [activeTab, setActiveTab] = useState<"upload" | "database">("upload");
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

  // Database records state
  const [dbStudents, setDbStudents] = useState<StudentRecord[]>([]);
  const [dbTotal, setDbTotal] = useState<number>(0);
  const [dbPage, setDbPage] = useState<number>(1);
  const [dbSearch, setDbSearch] = useState<string>("");
  const [dbLoading, setDbLoading] = useState<boolean>(false);
  const [dbStats, setDbStats] = useState<StudentStatsData | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const cancelRef = useRef<boolean>(false);
  const pauseRef = useRef<boolean>(false);
  const rowsRef = useRef<ParsedStudentRow[]>([]);
  rowsRef.current = rows;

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

  const handleDeleteStudent = async (id: string, name: string, gr: string) => {
    const confirmed = confirm(`Are you sure you want to delete student "${name}" (GR #${gr})?`);
    if (!confirmed) return;

    setDeletingId(id);
    const res = await deleteStudentApi(id);
    setDeletingId(null);

    if (res.success) {
      fetchDatabaseStudents(dbPage, dbSearch);
      fetchStats();
    } else {
      alert("Error: " + res.message);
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

  const processExcelFile = async (file: File) => {
    try {
      setFileName(file.name);
      setFileSize((file.size / 1024).toFixed(1) + " KB");
      setUploadFinished(false);

      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: "array", cellDates: true });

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

      if (onlyFailed && (row.uploadStatus === "success" || row.uploadStatus === "skipped")) continue;
      if (!onlyFailed && (row.uploadStatus === "success" || row.uploadStatus === "skipped")) continue;

      if (!row.isValid) {
        updateRowStatus(row.id, "error", row.errors.join(", "));
        continue;
      }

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
        const result = await uploadStudentApi(payload);

        if (result.success) {
          if (result.action === "skipped" || result.skipped || result.isDuplicate) {
            updateRowStatus(row.id, "skipped", result.message, "skipped");
          } else {
            updateRowStatus(row.id, "success", result.message, result.action);
          }
        } else {
          updateRowStatus(row.id, "error", result.message || result.error || "Failed to save");
        }
      } catch (err: any) {
        updateRowStatus(row.id, "error", err.message || "Network error");
      }

      await new Promise((r) => setTimeout(r, 100));
    }

    setIsUploading(false);
    setUploadFinished(true);
  };

  // Metrics
  const totalRows = rows.length;
  const successCount = rows.filter((r) => r.uploadStatus === "success").length;
  const skippedCount = rows.filter((r) => r.uploadStatus === "skipped").length;
  const errorCount = rows.filter((r) => r.uploadStatus === "error").length;
  const pendingCount = rows.filter((r) => r.uploadStatus === "idle" || r.uploadStatus === "uploading").length;
  const progressPercent = totalRows > 0 ? Math.round(((successCount + skippedCount + errorCount) / totalRows) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-zinc-100 to-emerald-50/30 text-slate-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveTab("upload")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "upload"
                ? "bg-white text-emerald-700 shadow-xs border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Excel File Upload & Verification
          </button>
          <button
            onClick={() => setActiveTab("database")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "database"
                ? "bg-white text-emerald-700 shadow-xs border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Live Database View
          </button>
        </div>

        {activeTab === "upload" ? (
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
        ) : (
          <StudentDatabaseView
            students={dbStudents}
            total={dbTotal}
            page={dbPage}
            totalPages={Math.ceil(dbTotal / 20) || 1}
            loading={dbLoading}
            search={dbSearch}
            stats={dbStats}
            deletingId={deletingId}
            onSearchChange={(q) => {
              setDbSearch(q);
              fetchDatabaseStudents(1, q);
            }}
            onPageChange={(p) => fetchDatabaseStudents(p, dbSearch)}
            onRefresh={() => {
              fetchDatabaseStudents(dbPage, dbSearch);
              fetchStats();
            }}
            onDeleteStudent={handleDeleteStudent}
          />
        )}
      </main>
    </div>
  );
}
