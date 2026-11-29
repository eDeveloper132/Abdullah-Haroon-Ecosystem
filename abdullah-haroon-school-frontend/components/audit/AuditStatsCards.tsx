"use client";

import React from "react";
import type { AuditStatsData, IntegrityCheckResult } from "../../types/audit";

interface AuditStatsCardsProps {
  stats: AuditStatsData | null;
  integrityResult: IntegrityCheckResult | null;
  onRunIntegrityCheck: () => void;
  isLoadingIntegrity: boolean;
}

export const AuditStatsCards: React.FC<AuditStatsCardsProps> = ({
  stats,
  integrityResult,
  onRunIntegrityCheck,
  isLoadingIntegrity,
}) => {
  const formatPkr = (val: number | undefined) => {
    return `PKR ${(val || 0).toLocaleString("en-PK")}`;
  };

  const isVerified = integrityResult?.overallStatus === "VERIFIED_TAMPER_FREE";

  return (
    <div className="space-y-4">
      {/* Top Banner: Auditor Authority & Purpose */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-slate-700/60 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-32 -mb-16 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold tracking-wide uppercase">
                System Audit & Security
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-semibold tracking-wide">
                Staff Attribution: Miss Hina (USR-102)
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white">
              Official School Audit Trail & System Activity
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Real-time immutable logging of financial fee collections, payment reversals, voucher issuance,
              and student status lifecycle changes with server-enforced timestamps and tamper-proof sequential verification.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              onClick={onRunIntegrityCheck}
              disabled={isLoadingIntegrity}
              className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs shadow-md shadow-emerald-700/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <svg className={`w-4 h-4 ${isLoadingIntegrity ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>{isLoadingIntegrity ? "Verifying..." : "Verify Sequential Integrity"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Primary KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Audited Events */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Audited Events
            </span>
            <div className="p-1.5 rounded-lg border text-xs text-blue-700 bg-blue-50 border-blue-200">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
            {(stats?.totalEvents || 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            <span>Financial & lifecycle transactions</span>
          </div>
        </div>

        {/* Card 2: Total Financial Volume Logged */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Audited Collections
            </span>
            <div className="p-1.5 rounded-lg border text-xs text-emerald-700 bg-emerald-50 border-emerald-200">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-700 mt-2">
            {formatPkr(stats?.totalFinancialVolume)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{(stats?.financialEvents || 0).toLocaleString()} payments verified</span>
          </div>
        </div>

        {/* Card 3: Reversals & Refunds */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Reversals & Refunds
            </span>
            <div className="p-1.5 rounded-lg border text-xs text-amber-700 bg-amber-50 border-amber-200">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-800 mt-2">
            {stats?.reversalCount || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>Volume: {formatPkr(stats?.reversalAmount)}</span>
          </div>
        </div>

        {/* Card 4: Sequential Integrity Verification */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Sequential Integrity
            </span>
            <div className={`p-1.5 rounded-lg border text-xs ${
              isVerified
                ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                : "text-slate-700 bg-slate-50 border-slate-200"
            }`}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <div className="text-lg sm:text-xl font-black mt-2 text-slate-900 truncate">
            {integrityResult ? (
              isVerified ? (
                <span className="text-emerald-600 flex items-center gap-1.5 text-base sm:text-lg">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  Tamper-Free (0 Gaps)
                </span>
              ) : (
                <span className="text-amber-600 text-base sm:text-lg">Anomaly Flagged</span>
              )
            ) : (
              <span className="text-slate-400 text-sm font-semibold">Ready for Verification</span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 truncate">
            {integrityResult
              ? `${integrityResult.vouchers.totalChecked} vouchers / ${integrityResult.receipts.totalChecked} receipts`
              : "VCH-YYYYMM & REC-YYYYMM"}
          </div>
        </div>
      </div>

      {/* Staff Attribution Bar (if operators available) */}
      {stats?.operators && stats.operators.length > 0 && (
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              Audited Staff & Cashier Attribution Breakdown
            </span>
            <span className="text-[10px] text-slate-400">
              Attributed to verified system user IDs
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {stats.operators.map((op, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between gap-3 shadow-2xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-xs text-slate-800 truncate">
                    {op.name}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    ID: {op.id}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-emerald-700">
                    {formatPkr(op.totalAmountCollected)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {op.totalTransactions} collections
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
