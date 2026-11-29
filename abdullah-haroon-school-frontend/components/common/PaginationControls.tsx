"use client";

import React from "react";

interface PaginationControlsProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  itemsLabel?: string;
  onPageChange: (newPage: number) => void;
}

const getPageRange = (current: number, total: number, maxButtons: number): number[] => {
  if (total <= maxButtons) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  let start = Math.max(1, current - Math.floor(maxButtons / 2));
  let end = start + maxButtons - 1;
  if (end > total) {
    end = total;
    start = Math.max(1, end - maxButtons + 1);
  }
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
};

export const PaginationControls: React.FC<PaginationControlsProps> = ({
  page,
  totalPages,
  totalItems,
  itemsLabel = "records",
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  // Maximum 5 page buttons on mobile view (<640px)
  const mobilePages = getPageRange(page, totalPages, 5);

  // Maximum 10 page buttons on PC / desktop view (>=640px)
  const desktopPages = getPageRange(page, totalPages, 10);

  return (
    <div className="p-3 sm:p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-slate-50/50">
      <div className="text-slate-500 text-[11px] sm:text-xs">
        Page <span className="font-bold text-slate-800">{page}</span> of{" "}
        <span className="font-bold text-slate-800">{totalPages}</span>
        {totalItems !== undefined && (
          <span className="text-slate-400 ml-1">
            ({totalItems.toLocaleString()} {itemsLabel})
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-center">
        {/* Prev Button */}
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-2.5 sm:px-3 py-1.5 border border-slate-200 rounded-xl text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white transition-all cursor-pointer text-xs font-semibold shadow-2xs flex items-center gap-1 active:scale-95"
          aria-label="Previous Page"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
          </svg>
          <span className="hidden sm:inline">Prev</span>
        </button>

        {/* Mobile Page Buttons: Maximum 5 on Mobile View */}
        <div className="flex sm:hidden items-center gap-1">
          {mobilePages.map((p) => {
            const isActive = p === page;
            return (
              <button
                key={`mobile-${p}`}
                onClick={() => onPageChange(p)}
                className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-2xs font-extrabold"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
                aria-label={`Go to page ${p}`}
                aria-current={isActive ? "page" : undefined}
              >
                {p}
              </button>
            );
          })}
        </div>

        {/* PC Page Buttons: Maximum 10 on Desktop View */}
        <div className="hidden sm:flex items-center gap-1">
          {desktopPages.map((p) => {
            const isActive = p === page;
            return (
              <button
                key={`desktop-${p}`}
                onClick={() => onPageChange(p)}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-2xs font-extrabold"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
                aria-label={`Go to page ${p}`}
                aria-current={isActive ? "page" : undefined}
              >
                {p}
              </button>
            );
          })}
        </div>

        {/* Next Button */}
        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-2.5 sm:px-3 py-1.5 border border-slate-200 rounded-xl text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white transition-all cursor-pointer text-xs font-semibold shadow-2xs flex items-center gap-1 active:scale-95"
          aria-label="Next Page"
        >
          <span className="hidden sm:inline">Next</span>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
};
