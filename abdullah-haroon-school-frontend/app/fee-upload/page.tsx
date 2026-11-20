"use client";

import React, { useState, useEffect, useRef } from "react";
import * as XLSX from "xlsx";
import type { ParsedFeeRow, FeeStructureRecord, FeeStatsData, FeePayload } from "../../types/fee";
import { parseFeeWorksheet } from "../../utils/excelParser";
import { uploadFeeApi, getFeeStructuresApi, getFeeStatsApi, deleteFeeStructureApi } from "../../services/api/feeApi";
import { Navbar } from "../../components/common/Navbar";
import { FeeDropzone } from "../../components/fee-upload/FeeDropzone";
import { FeeStatsPanel } from "../../components/fee-upload/FeeStatsPanel";
import { FeeActionButtons } from "../../components/fee-upload/FeeActionButtons";
import { FeePreviewTable } from "../../components/fee-upload/FeePreviewTable";
import { FeeDatabaseView } from "../../components/fee-upload/FeeDatabaseView";

export default function FeeUploadPage() {
  const [activeTab, setActiveTab] = useState<"upload" | "database">("upload");
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<string>("");
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [rows, setRows] = useState<ParsedFeeRow[]>([]);
  const [searchFilter, setSearchFilter] = useState<string>("");
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Upload execution state
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [currentRowIndex, setCurrentRowIndex] = useState<number>(0);
  const [uploadFinished, setUploadFinished] = useState<boolean>(false);

  // Database records state
  const [dbFees, setDbFees] = useState<FeeStructureRecord[]>([]);
  const [dbTotal, setDbTotal] = useState<number>(0);
  const [dbPage, setDbPage] = useState<number>(1);
  const [dbSearch, setDbSearch] = useState<string>("");
  const [dbLoading, setDbLoading] = useState<boolean>(false);
  const [dbStats, setDbStats] = useState<FeeStatsData | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const cancelRef = useRef<boolean>(false);
  const pauseRef = useRef<boolean>(false);
  const rowsRef = useRef<ParsedFeeRow[]>([]);
  rowsRef.current = rows;

  useEffect(() => {
    if (activeTab === "database") {
      fetchDatabaseFees(1, dbSearch);
      fetchFeeStats();
    }
  }, [activeTab]);

  const fetchFeeStats = async () => {
    const res = await getFeeStatsApi();
    if (res.success && res.stats) {
      setDbStats(res.stats);
    }
  };

  const fetchDatabaseFees = async (page: number = 1, q: string = dbSearch) => {
    setDbLoading(true);
    const res = await getFeeStructuresApi({ page, limit: 15, q });
    if (res.success) {
      setDbFees(res.data);
      setDbTotal(res.total || res.count || res.data.length);
      setDbPage(res.page || page);
    }
    setDbLoading(false);
  };

  const handleDeleteFee = async (id: string, className: string) => {
    const confirmed = confirm(`Are you sure you want to delete fee structure for "${className}"?`);
    if (!confirmed) return;

    setDeletingId(id);
    const res = await deleteFeeStructureApi(id);
    setDeletingId(null);

    if (res.success) {
      fetchDatabaseFees(dbPage, dbSearch);
      fetchFeeStats();
    } else {
      alert("Error: " + res.message);
    }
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

      const parsed = parseFeeWorksheet(workbook.Sheets[firstSheet]);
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
        const result = await uploadFeeApi(payload);

        if (result.success) {
          if (result.action === "skipped" || result.skipped || result.isDuplicate) {
            updateRowStatus(row.id, "skipped", result.message, "skipped");
          } else {
            updateRowStatus(row.id, "success", result.message, result.action);
          }
        } else {
          updateRowStatus(row.id, "error", result.message || result.error || "Failed to save fee");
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-zinc-100 to-indigo-50/30 text-slate-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveTab("upload")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "upload"
                ? "bg-white text-indigo-700 shadow-xs border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Fee Excel File Upload
          </button>
          <button
            onClick={() => setActiveTab("database")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "database"
                ? "bg-white text-indigo-700 shadow-xs border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Configured Rates in Database
          </button>
        </div>

        {activeTab === "upload" ? (
          <div className="space-y-6">
            <FeeDropzone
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
                  <FeeStatsPanel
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

                  <FeeActionButtons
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

                <FeePreviewTable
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
          <FeeDatabaseView
            feeList={dbFees}
            total={dbTotal}
            page={dbPage}
            totalPages={Math.ceil(dbTotal / 15) || 1}
            loading={dbLoading}
            search={dbSearch}
            stats={dbStats}
            deletingId={deletingId}
            onSearchChange={(q) => {
              setDbSearch(q);
              fetchDatabaseFees(1, q);
            }}
            onPageChange={(p) => fetchDatabaseFees(p, dbSearch)}
            onRefresh={() => {
              fetchDatabaseFees(dbPage, dbSearch);
              fetchFeeStats();
            }}
            onDeleteFee={handleDeleteFee}
          />
        )}
      </main>
    </div>
  );
}
