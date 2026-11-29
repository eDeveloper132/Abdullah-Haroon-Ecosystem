"use client";

import React from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  accent?: "emerald" | "indigo" | "teal" | "purple" | "amber" | "slate";
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtitle,
  icon,
  accent = "slate",
}) => {
  const accentColorMap = {
    emerald: "text-emerald-700 bg-emerald-50 border-emerald-200",
    indigo: "text-indigo-700 bg-indigo-50 border-indigo-200",
    teal: "text-teal-700 bg-teal-50 border-teal-200",
    purple: "text-purple-700 bg-purple-50 border-purple-200",
    amber: "text-amber-700 bg-amber-50 border-amber-200",
    slate: "text-slate-800 bg-slate-50 border-slate-200",
  };

  const badgeClass = accentColorMap[accent] || accentColorMap.slate;

  return (
    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">
          {label}
        </span>
        {icon && (
          <div className={`p-1.5 rounded-lg border text-xs ${badgeClass}`}>
            {icon}
          </div>
        )}
      </div>

      <div className="text-xl sm:text-2xl font-black text-slate-900 mt-2 tracking-tight">
        {value}
      </div>

      {subtitle && (
        <div className="text-[10px] sm:text-[11px] text-slate-400 font-medium mt-1 truncate">
          {subtitle}
        </div>
      )}
    </div>
  );
};
