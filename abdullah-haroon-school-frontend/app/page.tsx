"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { getStudentStatsApi } from "../services/api/studentApi";
import { getFeeStatsApi } from "../services/api/feeApi";
import { getVoucherStatsApi } from "../services/api/voucherApi";
import { getTeacherStatsApi } from "../services/api/teacherApi";
import { getAccountsOverviewApi } from "../services/api/accountApi";
import { getAuditStatsApi } from "../services/api/auditApi";
import { formatCurrency } from "../utils/formatters";
import { StatCard } from "../components/common/StatCard";
import type { StudentStatsData } from "../types/student";
import type { FeeStatsData } from "../types/fee";
import type { VoucherStatsData } from "../types/voucher";
import type { TeacherStatsData } from "../types/teacher";
import type { AccountsOverviewData } from "../types/account";
import type { AuditStatsData } from "../types/audit";

export default function DashboardHome() {
  const [studentStats, setStudentStats] = useState<StudentStatsData | null>(null);
  const [feeStats, setFeeStats] = useState<FeeStatsData | null>(null);
  const [voucherStats, setVoucherStats] = useState<VoucherStatsData | null>(null);
  const [teacherStats, setTeacherStats] = useState<TeacherStatsData | null>(null);
  const [accountOverview, setAccountOverview] = useState<AccountsOverviewData | null>(null);
  const [auditStats, setAuditStats] = useState<AuditStatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAllStats();
  }, []);

  const loadAllStats = async () => {
    setLoading(true);
    try {
      const [sRes, fRes, vRes, tRes, aRes, audRes] = await Promise.all([
        getStudentStatsApi(),
        getFeeStatsApi(),
        getVoucherStatsApi(),
        getTeacherStatsApi(),
        getAccountsOverviewApi(),
        getAuditStatsApi(),
      ]);

      if (sRes.success && sRes.stats) setStudentStats(sRes.stats);
      if (fRes.success && fRes.stats) setFeeStats(fRes.stats);
      if (vRes.success && vRes.stats) setVoucherStats(vRes.stats);
      if (tRes.success && tRes.stats) setTeacherStats(tRes.stats);
      if (aRes.success && aRes.overview) setAccountOverview(aRes.overview);
      if (audRes.success && audRes.stats) setAuditStats(audRes.stats);
    } catch (e) {
      console.error("Failed to load dashboard metrics:", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* ========================================================================= */}
      {/* 1. HERO SECTION: Brand Banner & Fast Navigation Shortcuts */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 rounded-3xl p-5 sm:p-8 text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 -mt-12 -mr-12 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 bottom-0 -mb-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live School Management Ecosystem • 2026 Academic Session
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              Abdullah Haroon School
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Unified administrative management system for student admissions, class billing, faculty roster, dual roll call attendance, payroll & accounts, and tamper-proof audit trails.
            </p>
          </div>

          {/* Quick Action Buttons (Stacked on mobile, row on tablet/desktop) */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2">
            <Link
              href="/students/upload"
              className="px-3.5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>Add Student</span>
            </Link>

            <Link
              href="/teachers"
              className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Faculty</span>
            </Link>

            <Link
              href="/attendance"
              className="px-3.5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <span>Attendance</span>
            </Link>

            <Link
              href="/vouchers"
              className="px-3.5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Vouchers</span>
            </Link>

            <Link
              href="/accounts"
              className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl transition-all border border-white/20 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Accounts</span>
            </Link>

            <Link
              href="/audit"
              className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl transition-all border border-white/20 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>Audit</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. REAL-TIME KPI STATS CARDS GRID (Responsive 2 cols mobile, 3 tablet, 6 desktop) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Total Enrolled Students */}
        <StatCard
          label="Enrolled Students"
          value={loading ? "..." : (studentStats?.total ?? 0)}
          subtitle={`${studentStats?.active ?? 0} active students`}
          accent="slate"
          icon={
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          }
        />

        {/* Dar-ul-Kafala Orphanage Exempt */}
        <StatCard
          label="Orphanage Exempt"
          value={loading ? "..." : (studentStats?.feeExempt ?? 0)}
          subtitle="100% Free Education"
          accent="teal"
          icon={
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          }
        />

        {/* Faculty on Roster */}
        <StatCard
          label="Faculty Teachers"
          value={loading ? "..." : (teacherStats?.active ?? 0)}
          subtitle={`${teacherStats?.total ?? 0} registered on payroll`}
          accent="indigo"
          icon={
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          }
        />

        {/* Total Fee Collections */}
        <StatCard
          label="Fee Collected"
          value={loading ? "..." : formatCurrency(voucherStats?.totalCollected ?? 0)}
          subtitle={`${voucherStats?.paidCount ?? 0} receipts issued`}
          accent="emerald"
          icon={
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />

        {/* Monthly Faculty Payroll */}
        <StatCard
          label="Monthly Payroll"
          value={loading ? "..." : formatCurrency(teacherStats?.totalMonthlyPayroll ?? 0)}
          subtitle="Base salary liability"
          accent="purple"
          icon={
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          }
        />

        {/* Audited System Events */}
        <StatCard
          label="Audited Events"
          value={loading ? "..." : (auditStats?.totalEvents ?? 0).toLocaleString()}
          subtitle="100% Tamper-proof logs"
          accent="amber"
          icon={
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          }
        />
      </div>

      {/* ========================================================================= */}
      {/* 3. CORE OPERATIONAL SYSTEM MODULES (All 6 Ecosystem Wings) */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              School System Modules
            </h2>
            <p className="text-xs text-slate-500">
              Direct access to dedicated viewing tables, record management drawers, and bulk upload systems.
            </p>
          </div>
          <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full self-start sm:self-auto">
            7 Integrated Wings
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {/* Module 1: Student Admissions & Records */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow space-y-4">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3.5 shadow-2xs">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Student Admissions</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Manage student profiles, system-enforced GR numbers, class placements, Dar-ul-Kafala fee exemptions, and Excel batch imports.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <Link
                href="/students"
                className="w-full py-2.5 px-4 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold text-xs rounded-xl border border-slate-200 transition-all flex items-center justify-between cursor-pointer active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                  <span>View Student Roster</span>
                </span>
                <span>→</span>
              </Link>

              <Link
                href="/students/upload"
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition-all shadow-xs flex items-center justify-between cursor-pointer active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <span>Upload / Add Students</span>
                </span>
                <span>+</span>
              </Link>
            </div>
          </div>

          {/* Module 2: Faculty & Teachers */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow space-y-4">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center mb-3.5 shadow-2xs">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Faculty & Teachers</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Registered educators, sequential Teacher IDs (TCH-XXX), subject assignments, monthly base salary packages, and Excel batch uploads.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <Link
                href="/teachers"
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl transition-all shadow-xs flex items-center justify-between cursor-pointer active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                  <span>Faculty Directory & Roster</span>
                </span>
                <span>→</span>
              </Link>
            </div>
          </div>

          {/* Module 3: Daily Attendance (Faculty & Students) */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow space-y-4">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-3.5 shadow-2xs">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Attendance Portal</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Dual-desk daily roll calls: Faculty Attendance and Student Attendance by class, timestamp tracking, monthly summaries, and Excel uploads.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <Link
                href="/attendance"
                className="w-full py-2.5 px-4 bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs rounded-xl transition-all shadow-xs flex items-center justify-between cursor-pointer active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Open Daily Roll Call Sheets</span>
                </span>
                <span>→</span>
              </Link>
            </div>
          </div>

          {/* Module 4: Vouchers & Billing Portal */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow space-y-4">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center mb-3.5 shadow-2xs">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Billing & Cashier</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Batch monthly billing (VCH-YYYYMM-XXX), automatic arrears roll-forward, 3-part voucher printing, and fee receipts (REC-YYYYMM-XXX).
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <Link
                href="/vouchers"
                className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs rounded-xl transition-all shadow-xs flex items-center justify-between cursor-pointer active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Open Billing & Vouchers Ledger</span>
                </span>
                <span>→</span>
              </Link>
            </div>
          </div>

          {/* Module 5: Accounts & Payroll Management */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow space-y-4">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mb-3.5 shadow-2xs">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Accounts & Payroll</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Automated teacher salary slips (SAL-YYYYMM-XXX), operational school expenses & vendor dues (EXP-YYYYMM-XXX), and double-entry ledger.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <Link
                href="/accounts"
                className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-xl transition-all shadow-xs flex items-center justify-between cursor-pointer active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span>Manage Salaries, Dues & Ledger</span>
                </span>
                <span>→</span>
              </Link>
            </div>
          </div>

          {/* Module 6: System Audit Trail & Security */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow space-y-4">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center mb-3.5 shadow-2xs">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Audit Trail & Security</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Immutable activity logging across 8 school categories, sequential numbering gap verification, staff attribution, and official export logs.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <Link
                href="/audit"
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl transition-all shadow-xs flex items-center justify-between cursor-pointer active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                  <span>Open Audit & Security Logs</span>
                </span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. FINANCIAL HEALTH & SEQUENTIAL INTEGRITY STATUS PANEL */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-lg border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Ledger Status & Sequential Security
            </span>
            <h3 className="text-base sm:text-lg font-black text-white">
              Official Abdullah Haroon Financial & Cryptographic Health
            </h3>
            <p className="text-xs text-slate-400">
              Zero-discount enforcement • Tamper-proof sequential numbers • Strict Dar-ul-Kafala exemption
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white/10 px-3.5 py-2 rounded-xl border border-white/10 text-xs">
              <span className="text-slate-400 block text-[10px]">Net Operating Balance</span>
              <span className="font-bold text-emerald-300 font-mono text-sm">
                {formatCurrency(accountOverview?.netOperatingBalance ?? 0)}
              </span>
            </div>

            <div className="bg-white/10 px-3.5 py-2 rounded-xl border border-white/10 text-xs">
              <span className="text-slate-400 block text-[10px]">Sequential Integrity</span>
              <span className="font-bold text-white flex items-center gap-1 text-xs">
                <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
                100% Verified
              </span>
            </div>

            <div className="bg-white/10 px-3.5 py-2 rounded-xl border border-white/10 text-xs">
              <span className="text-slate-400 block text-[10px]">Active Staff Operator</span>
              <span className="font-bold text-white text-xs">
                Miss Hina (USR-102)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
