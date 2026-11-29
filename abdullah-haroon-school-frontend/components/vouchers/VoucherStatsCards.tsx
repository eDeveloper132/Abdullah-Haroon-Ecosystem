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
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 print:hidden">
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Total Generated</div>
        <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">{stats.totalVouchers}</div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider">Total Billed</div>
        <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
          {formatCurrency(stats.totalBilled)}
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="text-[11px] text-emerald-600 font-semibold uppercase tracking-wider">Total Collected</div>
        <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
          {formatCurrency(stats.totalCollected)}
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="text-[11px] text-rose-600 font-semibold uppercase tracking-wider">Pending / Arrears</div>
        <div className="text-xl sm:text-2xl font-black text-rose-600 mt-1">
          {formatCurrency(stats.totalPending)}
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs col-span-2 sm:col-span-1">
        <div className="text-[11px] text-purple-600 font-semibold uppercase tracking-wider">Exempt (Dar-ul-Kafala)</div>
        <div className="text-xl sm:text-2xl font-black text-purple-600 mt-1">{stats.exemptCount}</div>
      </div>
    </div>
  );
};
