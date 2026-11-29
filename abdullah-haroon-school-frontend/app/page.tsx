"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Navbar } from "../components/common/Navbar";
import { getStudentStatsApi } from "../services/api/studentApi";
import { getFeeStatsApi } from "../services/api/feeApi";
import { getVoucherStatsApi } from "../services/api/voucherApi";
import { formatCurrency } from "../utils/formatters";
import type { StudentStatsData } from "../types/student";
import type { FeeStatsData } from "../types/fee";
import type { VoucherStatsData } from "../types/voucher";

export default function DashboardHome() {
  const [studentStats, setStudentStats] = useState<StudentStatsData | null>(null);
  const [feeStats, setFeeStats] = useState<FeeStatsData | null>(null);
  const [voucherStats, setVoucherStats] = useState<VoucherStatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAllStats();
  }, []);

  const loadAllStats = async () => {
    setLoading(true);
    try {
      const [sRes, fRes, vRes] = await Promise.all([
        getStudentStatsApi(),
        getFeeStatsApi(),
        getVoucherStatsApi(),
      ]);
      if (sRes.success && sRes.stats) setStudentStats(sRes.stats);
      if (fRes.success && fRes.stats) setFeeStats(fRes.stats);
      if (vRes.success && vRes.stats) setVoucherStats(vRes.stats);
    } catch (e) {
      console.error("Failed to load dashboard metrics:", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-zinc-100 to-emerald-50/20 text-slate-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 -mt-12 -mr-12 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute left-1/3 bottom-0 -mb-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live School Management System
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Abdullah Haroon School
              </h1>
              <p className="text-sm sm:text-base text-slate-300">
                Centralized dashboard for student admissions, class fee structures, monthly billing voucher generation, and fee cashier desk.
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/students/upload"
                className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
                Upload Students
              </Link>

              <Link
                href="/fees/upload"
                className="px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
                Configure Fees
              </Link>

              <Link
                href="/vouchers"
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl transition-all border border-white/20 flex items-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Vouchers & Cashier
              </Link>
            </div>
          </div>
        </div>

        {/* Real-time KPI Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 block">Total Enrolled</span>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              {loading ? "..." : studentStats?.total ?? 0}
            </div>
            <Link href="/students" className="text-[10px] text-emerald-600 font-bold hover:underline mt-1 block">
              View records →
            </Link>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-semibold text-emerald-700 block">Active Students</span>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
              {loading ? "..." : studentStats?.active ?? 0}
            </div>
            <span className="text-[10px] text-slate-400 block mt-1">Verified attendance</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-semibold text-teal-700 block">Orphanage Exempt</span>
            <div className="text-xl sm:text-2xl font-black text-teal-600 mt-1">
              {loading ? "..." : studentStats?.feeExempt ?? 0}
            </div>
            <span className="text-[10px] text-slate-400 block mt-1">100% Free education</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-semibold text-indigo-700 block">Configured Classes</span>
            <div className="text-xl sm:text-2xl font-black text-indigo-700 mt-1">
              {loading ? "..." : feeStats?.totalClasses ?? 0}
            </div>
            <Link href="/fees" className="text-[10px] text-indigo-600 font-bold hover:underline mt-1 block">
              View rates →
            </Link>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-semibold text-purple-700 block">Vouchers Generated</span>
            <div className="text-xl sm:text-2xl font-black text-purple-700 mt-1">
              {loading ? "..." : voucherStats?.totalVouchers ?? 0}
            </div>
            <Link href="/vouchers" className="text-[10px] text-purple-600 font-bold hover:underline mt-1 block">
              Billing portal →
            </Link>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 block">Total Fee Collected</span>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              {loading ? "..." : formatCurrency(voucherStats?.totalCollected ?? 0)}
            </div>
            <span className="text-[10px] text-emerald-600 font-semibold block mt-1">Cashier receipts</span>
          </div>
        </div>

        {/* 3 Main Modular Systems (Split into dedicated View and Upload pages) */}
        <div>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900">System Modules</h2>
            <p className="text-xs text-slate-500">
              Each module is organized into dedicated View Records and Upload portals.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Module 1: Student Admissions */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow space-y-5">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900">Student Admissions</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Manage student profiles, GR numbers, class enrollments, Orphanage fee exemptions, and admissions status.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <Link
                  href="/students"
                  className="w-full py-2.5 px-4 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold text-xs rounded-xl border border-slate-200 transition-all flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                    </svg>
                    View Student Records Table
                  </span>
                  <span>→</span>
                </Link>

                <Link
                  href="/students/upload"
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition-all shadow-xs flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    Upload / Add Students (Excel / Form / Paste)
                  </span>
                  <span>+</span>
                </Link>
              </div>
            </div>

            {/* Module 2: Class Fee Structures */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow space-y-5">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center mb-4">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900">Class Fee Structures</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Configure monthly tuition rates, admission fees, monthly due dates, and late surcharge penalties per class.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <Link
                  href="/fees"
                  className="w-full py-2.5 px-4 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold text-xs rounded-xl border border-slate-200 transition-all flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                    </svg>
                    View Fee Records Table
                  </span>
                  <span>→</span>
                </Link>

                <Link
                  href="/fees/upload"
                  className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl transition-all shadow-xs flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    Upload / Configure Fees (Excel / Form / Paste)
                  </span>
                  <span>+</span>
                </Link>
              </div>
            </div>

            {/* Module 3: Vouchers & Billing Portal */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow space-y-5">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center mb-4">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900">Vouchers & Cashier Portal</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  One-click monthly voucher generation, automatic arrears roll-forward, 3-part strip voucher printing, and fee receipts.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <Link
                  href="/vouchers"
                  className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs rounded-xl transition-all shadow-xs flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    Open Billing & Vouchers Ledger
                  </span>
                  <span>→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
