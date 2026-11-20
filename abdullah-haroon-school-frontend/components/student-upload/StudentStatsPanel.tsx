"use client";

import React from "react";

interface StudentStatsPanelProps {
  totalRows: number;
  successCount: number;
  skippedCount: number;
  errorCount: number;
  pendingCount: number;
  isUploading: boolean;
  currentRowIndex: number;
  uploadFinished: boolean;
  progressPercent: number;
}

export const StudentStatsPanel: React.FC<StudentStatsPanelProps> = ({
  totalRows,
  successCount,
  skippedCount,
  errorCount,
  pendingCount,
  isUploading,
  currentRowIndex,
  uploadFinished,
  progressPercent,
}) => {
  return (
    <div className="space-y-4">
      {/* 5 Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Total Rows</div>
          <div className="text-xl font-bold text-slate-900 mt-0.5">{totalRows}</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs text-emerald-600 font-medium">Saved / New</div>
          <div className="text-xl font-bold text-emerald-600 mt-0.5">{successCount}</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs text-amber-600 font-medium">Skipped (Duplicate)</div>
          <div className="text-xl font-bold text-amber-600 mt-0.5">{skippedCount}</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs text-rose-600 font-medium">Errors / Failed</div>
          <div className="text-xl font-bold text-rose-600 mt-0.5">{errorCount}</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs text-slate-600 font-medium">Pending</div>
          <div className="text-xl font-bold text-slate-700 mt-0.5">{pendingCount}</div>
        </div>
      </div>

      {/* Progress Bar (Visible while uploading or finished) */}
      {(isUploading || uploadFinished) && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-700 flex items-center gap-2">
              {isUploading ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Uploading record {currentRowIndex + 1} of {totalRows}...
                </>
              ) : (
                <span className="text-emerald-700">✓ Upload process completed</span>
              )}
            </span>
            <span className="text-slate-900 font-bold">{progressPercent}%</span>
          </div>

          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
