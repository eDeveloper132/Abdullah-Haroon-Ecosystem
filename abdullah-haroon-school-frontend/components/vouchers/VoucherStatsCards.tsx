"use client";

import React from "react";
import type { VoucherStatsData } from "../../types/voucher";
import { formatCurrency } from "../../utils/formatters";

interface VoucherStatsCardsProps {
  stats: VoucherStatsData | null;
}

export const VoucherStatsCards: React.FC<VoucherStatsCardsProps> = ({ stats }) => {
  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 print:hidden">
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="text-xs text-slate-500 font-medium">Total Generated</div>
        <div className="text-xl font-bold text-slate-900 mt-0.5">{stats.totalVouchers}</div>
      </div>

      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="text-xs text-slate-600 font-medium">Total Billed</div>
        <div className="text-xl font-bold text-slate-900 mt-0.5">
          {formatCurrency(stats.totalBilled)}
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="text-xs text-emerald-600 font-medium">Total Collected</div>
        <div className="text-xl font-bold text-emerald-600 mt-0.5">
          {formatCurrency(stats.totalCollected)}
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="text-xs text-rose-600 font-medium">Pending / Arrears</div>
        <div className="text-xl font-bold text-rose-600 mt-0.5">
          {formatCurrency(stats.totalPending)}
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="text-xs text-purple-600 font-medium">Exempt (Orphanage)</div>
        <div className="text-xl font-bold text-purple-600 mt-0.5">{stats.exemptCount}</div>
      </div>
    </div>
  );
};
