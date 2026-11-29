"use client";

import React from "react";

interface ResponsiveTableContainerProps {
  children: React.ReactNode;
  headerSlot?: React.ReactNode;
  footerSlot?: React.ReactNode;
  hintText?: string;
}

export const ResponsiveTableContainer: React.FC<ResponsiveTableContainerProps> = ({
  children,
  headerSlot,
  footerSlot,
  hintText = "Swipe horizontally or tap Details for mobile drawer",
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      {headerSlot}

      {/* Mobile Swipe Cue Hint */}
      <div className="sm:hidden px-4 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
        <span className="flex items-center gap-1">
          <svg className="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
          {hintText}
        </span>
        <span className="text-slate-400 font-mono">scroll ➔</span>
      </div>

      {/* Scrollable table container */}
      <div className="overflow-x-auto -webkit-overflow-scrolling-touch scrollbar-thin scrollbar-thumb-slate-200">
        {children}
      </div>

      {footerSlot}
    </div>
  );
};
