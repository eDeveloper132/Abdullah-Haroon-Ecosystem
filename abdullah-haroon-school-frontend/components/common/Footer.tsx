"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const Footer = () => {
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();

  if (pathname === "/login") {
    return (
      <footer className="border-t border-slate-200/70 bg-white/60 text-slate-400 text-xs py-4 text-center print:hidden mt-auto">
        <p className="text-[11px]">
          © {currentYear} Haji Abdullah Haroon School Ecosystem. Restricted Access.
        </p>
      </footer>
    );
  }

  return (
    <footer className="border-t border-slate-200/90 bg-white/95 text-slate-600 text-xs print:hidden mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand & School Identity */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 flex items-center justify-center text-white font-black text-sm shadow-md shadow-emerald-600/20">
                AH
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm leading-tight">
                  Haji Abdullah Haroon School
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Educational Trust & School Ecosystem
                </p>
              </div>
            </div>

            <p className="text-slate-500 text-[11px] leading-relaxed max-w-sm">
              Official school administrative management system enforcing centralized student enrollment,
              standardized class tuition fees, automated arrears roll-over, and 3-part bank voucher generation.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                MongoDB Atlas Connected
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-medium border border-slate-200">
                Zero Sample Data Enforced
              </span>
            </div>
          </div>

          {/* Quick Links: Students */}
          <div>
            <h4 className="font-bold text-slate-900 text-[11px] uppercase tracking-wider mb-3">
              Students Portal
            </h4>
            <ul className="space-y-2 text-[11px]">
              <li>
                <Link
                  href="/students"
                  className="hover:text-emerald-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Admissions Ledger
                </Link>
              </li>
              <li>
                <Link
                  href="/students/upload"
                  className="hover:text-emerald-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Excel Bulk Upload
                </Link>
              </li>
              <li>
                <Link
                  href="/students/upload"
                  className="hover:text-emerald-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Manual Student Entry
                </Link>
              </li>
              <li>
                <Link
                  href="/students"
                  className="hover:text-emerald-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Export Student Data
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links: Class Fees */}
          <div>
            <h4 className="font-bold text-slate-900 text-[11px] uppercase tracking-wider mb-3">
              Fee Structures
            </h4>
            <ul className="space-y-2 text-[11px]">
              <li>
                <Link
                  href="/fees"
                  className="hover:text-indigo-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Class Rates Ledger
                </Link>
              </li>
              <li>
                <Link
                  href="/fees/upload"
                  className="hover:text-indigo-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Configure Class Fees
                </Link>
              </li>
              <li>
                <Link
                  href="/fees/upload"
                  className="hover:text-indigo-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Fee Excel Importer
                </Link>
              </li>
              <li>
                <Link
                  href="/fees"
                  className="hover:text-indigo-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Penalty & Due Rules
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links: Vouchers & Cashier */}
          <div>
            <h4 className="font-bold text-slate-900 text-[11px] uppercase tracking-wider mb-3">
              Billing & Cashier
            </h4>
            <ul className="space-y-2 text-[11px]">
              <li>
                <Link
                  href="/vouchers"
                  className="hover:text-purple-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Monthly Fee Vouchers
                </Link>
              </li>
              <li>
                <Link
                  href="/vouchers"
                  className="hover:text-purple-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Cashier Fee Collection
                </Link>
              </li>
              <li>
                <Link
                  href="/vouchers"
                  className="hover:text-purple-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  Official Receipts Desk
                </Link>
              </li>
              <li>
                <Link
                  href="/vouchers"
                  className="hover:text-purple-700 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-slate-400">›</span>
                  3-Part Strip Printing
                </Link>
              </li>
              <li>
                <Link
                  href="/audit"
                  className="hover:text-amber-700 transition-colors flex items-center gap-1.5 font-semibold text-slate-800"
                >
                  <span className="text-amber-500 font-bold">›</span>
                  Audit Trail & Verification
                </Link>
              </li>
              <li>
                <Link
                  href="/teachers"
                  className="hover:text-teal-700 transition-colors flex items-center gap-1.5 font-semibold text-slate-800"
                >
                  <span className="text-teal-500 font-bold">›</span>
                  Teacher & Faculty Records
                </Link>
              </li>
              <li>
                <Link
                  href="/attendance"
                  className="hover:text-blue-700 transition-colors flex items-center gap-1.5 font-semibold text-slate-800"
                >
                  <span className="text-blue-500 font-bold">›</span>
                  Teacher Daily Attendance
                </Link>
              </li>
              <li>
                <Link
                  href="/accounts"
                  className="hover:text-emerald-700 transition-colors flex items-center gap-1.5 font-semibold text-slate-800"
                >
                  <span className="text-emerald-500 font-bold">›</span>
                  Accounts, Payroll & Dues
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Compliance */}
        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] text-slate-400">
          <div>
            © {currentYear} Haji Abdullah Haroon School Ecosystem. All rights reserved.
          </div>
          <div className="flex items-center gap-4">
            <span>Orphanage (Dar-ul-Kafala) 100% Fee Exemption</span>
            <span>•</span>
            <span>Tamper-proof Sequential VCH / REC Audit</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
