"use client";

import React from "react";
import type { IntegrityCheckResult } from "../../types/audit";

interface AuditIntegrityModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: IntegrityCheckResult | null;
  isLoading: boolean;
  onRerun: () => void;
}

export const AuditIntegrityModal: React.FC<AuditIntegrityModalProps> = ({
  isOpen,
  onClose,
  result,
  isLoading,
  onRerun,
}) => {
  if (!isOpen) return null;

  const isTamperFree = result?.overallStatus === "VERIFIED_TAMPER_FREE";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight text-white leading-tight">
                Sequential Numbering Integrity Audit
              </h3>
              <p className="text-[11px] text-slate-400">
                Audited under Muhammad Ahsan Ali (IT Manager & Auditor)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-700">
          {isLoading ? (
            <div className="py-12 text-center space-y-3">
              <div className="inline-block w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
              <p className="font-semibold text-slate-600">Running sequential continuity check across all database records...</p>
            </div>
          ) : result ? (
            <>
              {/* Overall Status Banner */}
              <div
                className={`p-4 rounded-2xl border flex items-start gap-3.5 ${
                  isTamperFree
                    ? "bg-emerald-50/90 border-emerald-200 text-emerald-900"
                    : "bg-amber-50/90 border-amber-200 text-amber-900"
                }`}
              >
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    isTamperFree ? "bg-emerald-600 text-white" : "bg-amber-600 text-white"
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {isTamperFree ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    )}
                  </svg>
                </div>
                <div>
                  <h4 className="font-black text-sm">
                    {isTamperFree
                      ? "SYSTEM INTEGRITY VERIFIED: ZERO TAMPERING DETECTED"
                      : "AUDIT ALERT: SEQUENTIAL ANOMALIES DETECTED"}
                  </h4>
                  <p className="text-[11px] mt-0.5 opacity-90 leading-relaxed">
                    {isTamperFree
                      ? "All voucher serials (VCH-YYYYMM-XXX) and collection receipts (REC-YYYYMM-XXX) are strictly sequential, gapless, and free of duplicate numbering."
                      : "Potential serial number gaps or duplicate entries were discovered during integrity analysis. Review the breakdown below."}
                  </p>
                  <div className="text-[10px] mt-1.5 opacity-70 font-mono">
                    Check Timestamp: {new Date(result.timestamp).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* 2 Comparison Cards: Vouchers vs Receipts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Vouchers Section */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs uppercase tracking-wider text-slate-700">
                      Fee Vouchers
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold">
                      Format: VCH-YYYYMM-XXX
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-200/70">
                      <span className="text-slate-500">Total Vouchers Analyzed:</span>
                      <strong className="font-mono text-slate-800">{result.vouchers.totalChecked}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/70">
                      <span className="text-slate-500">Sequential Gaps:</span>
                      <span className={`font-bold font-mono ${result.vouchers.gapsDetected.length === 0 ? "text-emerald-700" : "text-red-700"}`}>
                        {result.vouchers.gapsDetected.length === 0 ? "0 (Continuous)" : `${result.vouchers.gapsDetected.length} Detected`}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/70">
                      <span className="text-slate-500">Duplicate Serials:</span>
                      <span className={`font-bold font-mono ${result.vouchers.duplicatesDetected.length === 0 ? "text-emerald-700" : "text-red-700"}`}>
                        {result.vouchers.duplicatesDetected.length === 0 ? "0 (Unique)" : `${result.vouchers.duplicatesDetected.length} Duplicates`}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Integrity Status:</span>
                      <strong className={result.vouchers.isTamperFree ? "text-emerald-700" : "text-red-700"}>
                        {result.vouchers.isTamperFree ? "Verified Intact" : "Failed Verification"}
                      </strong>
                    </div>
                  </div>

                  {result.vouchers.gapsDetected.length > 0 && (
                    <div className="p-2 bg-red-50 rounded-xl border border-red-200 text-[10px] text-red-800 space-y-1">
                      <span className="font-bold">Missing Voucher Sequences:</span>
                      <div className="font-mono">{result.vouchers.gapsDetected.slice(0, 5).join(", ")}</div>
                    </div>
                  )}
                </div>

                {/* Receipts Section */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs uppercase tracking-wider text-slate-700">
                      Payment Receipts
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      Format: REC-YYYYMM-XXX
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-200/70">
                      <span className="text-slate-500">Total Receipts Analyzed:</span>
                      <strong className="font-mono text-slate-800">{result.receipts.totalChecked}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/70">
                      <span className="text-slate-500">Sequential Gaps:</span>
                      <span className={`font-bold font-mono ${result.receipts.gapsDetected.length === 0 ? "text-emerald-700" : "text-red-700"}`}>
                        {result.receipts.gapsDetected.length === 0 ? "0 (Continuous)" : `${result.receipts.gapsDetected.length} Detected`}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/70">
                      <span className="text-slate-500">Duplicate Serials:</span>
                      <span className={`font-bold font-mono ${result.receipts.duplicatesDetected.length === 0 ? "text-emerald-700" : "text-red-700"}`}>
                        {result.receipts.duplicatesDetected.length === 0 ? "0 (Unique)" : `${result.receipts.duplicatesDetected.length} Duplicates`}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Integrity Status:</span>
                      <strong className={result.receipts.isTamperFree ? "text-emerald-700" : "text-red-700"}>
                        {result.receipts.isTamperFree ? "Verified Intact" : "Failed Verification"}
                      </strong>
                    </div>
                  </div>

                  {result.receipts.gapsDetected.length > 0 && (
                    <div className="p-2 bg-red-50 rounded-xl border border-red-200 text-[10px] text-red-800 space-y-1">
                      <span className="font-bold">Missing Receipt Sequences:</span>
                      <div className="font-mono">{result.receipts.gapsDetected.slice(0, 5).join(", ")}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Auditor Certification Box */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px]">
                <div>
                  <span className="font-bold text-slate-800 block">
                    Certified Auditor Attestation
                  </span>
                  <span className="text-slate-500">
                    Verified under authority of Muhammad Ahsan Ali & Sir Saleh Muhammad
                  </span>
                </div>
                {result.overallStatus === "VERIFIED_TAMPER_FREE" ? (
                  <div className="flex items-center gap-2 text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 shrink-0">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Sequential Audit Passed</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-rose-800 font-bold bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 shrink-0">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>Anomalies Detected</span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-slate-500">
              No verification has been run yet. Click Re-run below to execute check.
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            onClick={onRerun}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 font-bold text-xs text-slate-700 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <svg className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Re-run Integrity Check</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all cursor-pointer shadow-xs"
          >
            Close Report
          </button>
        </div>
      </div>
    </div>
  );
};
