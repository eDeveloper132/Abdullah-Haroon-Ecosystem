"use client";

import React from "react";

interface StudentActionButtonsProps {
  isUploading: boolean;
  isPaused: boolean;
  totalRows: number;
  errorCount: number;
  onStartUpload: (onlyFailed?: boolean) => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
}

export const StudentActionButtons: React.FC<StudentActionButtonsProps> = ({
  isUploading,
  isPaused,
  totalRows,
  errorCount,
  onStartUpload,
  onPause,
  onResume,
  onCancel,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!isUploading ? (
        <>
          <button
            onClick={() => onStartUpload(false)}
            disabled={totalRows === 0}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Upload to Database (One by One)
          </button>

          {errorCount > 0 && (
            <button
              onClick={() => onStartUpload(true)}
              className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer"
            >
              Retry Failed ({errorCount})
            </button>
          )}
        </>
      ) : (
        <>
          {!isPaused ? (
            <button
              onClick={onPause}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Pause
            </button>
          ) : (
            <button
              onClick={onResume}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Resume
            </button>
          )}

          <button
            onClick={onCancel}
            className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer"
          >
            Cancel
          </button>
        </>
      )}
    </div>
  );
};
