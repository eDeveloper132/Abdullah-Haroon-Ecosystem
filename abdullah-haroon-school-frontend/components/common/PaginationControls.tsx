"use client";

import React from "react";

interface PaginationControlsProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  itemsLabel?: string;
  onPageChange: (newPage: number) => void;
}

export const PaginationControls: React.FC<PaginationControlsProps> = ({
  page,
  totalPages,
  totalItems,
  itemsLabel = "records",
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  return (
    <div className="p-3.5 sm:p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-slate-50/50">
      <span className="text-slate-500 text-[11px] sm:text-xs">
        Page <span className="font-bold text-slate-800">{page}</span> of{" "}
        <span className="font-bold text-slate-800">{totalPages}</span>
        {totalItems !== undefined && (
          <span className="text-slate-400 ml-1">
            (Total {totalItems.toLocaleString()} {itemsLabel})
          </span>
        )}
      </span>

      <div className="flex items-center gap-2">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-3.5 py-1.5 border border-slate-200 rounded-xl text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white transition-all cursor-pointer text-xs font-semibold shadow-2xs flex items-center gap-1 active:scale-95"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
          </svg>
          <span>Prev</span>
        </button>

        <span className="px-2 font-mono text-[11px] text-slate-400 sm:hidden">
          {page}/{totalPages}
        </span>

        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-3.5 py-1.5 border border-slate-200 rounded-xl text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white transition-all cursor-pointer text-xs font-semibold shadow-2xs flex items-center gap-1 active:scale-95"
        >
          <span>Next</span>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
};
