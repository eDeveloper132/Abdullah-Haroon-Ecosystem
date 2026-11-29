"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export const Navbar = () => {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isStudentActive = pathname.startsWith("/students") || pathname === "/upload";
  const isFeeActive = pathname.startsWith("/fees") || pathname === "/fee-upload";
  const isVoucherActive = pathname.startsWith("/vouchers");
  const isDashboardActive = pathname === "/";

  return (
    <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 flex items-center justify-center text-white font-bold shadow-md shadow-emerald-500/20 text-sm">
                AH
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 leading-tight">
                  Abdullah Haroon School
                </h1>
                <p className="text-[11px] text-slate-500 font-medium">Fee & Student Ecosystem</p>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1.5 lg:gap-2">
            {/* Dashboard Link */}
            <Link
              href="/"
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                isDashboardActive
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Dashboard
            </Link>

            {/* Students Section Dropdown / Group */}
            <div className="relative group">
              <div
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isStudentActive
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <span>Students</span>
                <svg className="w-3.5 h-3.5 text-slate-400 group-hover:rotate-180 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </div>

              {/* Flyout Menu */}
              <div className="absolute top-full left-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-2xl shadow-lg py-2 hidden group-hover:block transition-all z-40">
                <Link
                  href="/students"
                  className={`block px-4 py-2 text-xs font-semibold transition-colors ${
                    pathname === "/students" ? "text-emerald-700 bg-emerald-50" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    <span>View Student Records</span>
                  </div>
                  <span className="block text-[10px] text-slate-400 font-normal pl-3.5">
                    Search, filter & delete records
                  </span>
                </Link>

                <Link
                  href="/students/upload"
                  className={`block px-4 py-2 text-xs font-semibold transition-colors border-t border-slate-100 ${
                    pathname === "/students/upload" || pathname === "/upload"
                      ? "text-emerald-700 bg-emerald-50"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-600" />
                    <span>Upload Students</span>
                  </div>
                  <span className="block text-[10px] text-slate-400 font-normal pl-3.5">
                    Excel, manual entry & paste
                  </span>
                </Link>
              </div>
            </div>

            {/* Fee Structure Section Dropdown / Group */}
            <div className="relative group">
              <div
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isFeeActive
                    ? "bg-indigo-50 text-indigo-800 border border-indigo-200 shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span>Class Fees</span>
                <svg className="w-3.5 h-3.5 text-slate-400 group-hover:rotate-180 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </div>

              {/* Flyout Menu */}
              <div className="absolute top-full left-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-2xl shadow-lg py-2 hidden group-hover:block transition-all z-40">
                <Link
                  href="/fees"
                  className={`block px-4 py-2 text-xs font-semibold transition-colors ${
                    pathname === "/fees" ? "text-indigo-700 bg-indigo-50" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                    <span>View Fee Records</span>
                  </div>
                  <span className="block text-[10px] text-slate-400 font-normal pl-3.5">
                    Manage class fee rates
                  </span>
                </Link>

                <Link
                  href="/fees/upload"
                  className={`block px-4 py-2 text-xs font-semibold transition-colors border-t border-slate-100 ${
                    pathname === "/fees/upload" || pathname === "/fee-upload"
                      ? "text-indigo-700 bg-indigo-50"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                    <span>Upload Fee Structure</span>
                  </div>
                  <span className="block text-[10px] text-slate-400 font-normal pl-3.5">
                    Excel, manual entry & paste
                  </span>
                </Link>
              </div>
            </div>

            {/* Vouchers & Billing Link */}
            <Link
              href="/vouchers"
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                isVoucherActive
                  ? "bg-purple-50 text-purple-700 border border-purple-200 shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Vouchers & Billing
            </Link>
          </nav>

          {/* Mobile Menu Toggle Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Toggle Navigation"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 py-3 space-y-2">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2 rounded-xl text-xs font-semibold ${
                isDashboardActive ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              Dashboard Overview
            </Link>

            <div className="pt-2 pb-1 border-t border-slate-100">
              <span className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Students
              </span>
              <div className="grid grid-cols-2 gap-1 mt-1">
                <Link
                  href="/students"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold ${
                    pathname === "/students" ? "bg-emerald-50 text-emerald-700" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  View Records
                </Link>
                <Link
                  href="/students/upload"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold ${
                    pathname === "/students/upload" ? "bg-emerald-50 text-emerald-700" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Upload Students
                </Link>
              </div>
            </div>

            <div className="pt-2 pb-1 border-t border-slate-100">
              <span className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Class Fees
              </span>
              <div className="grid grid-cols-2 gap-1 mt-1">
                <Link
                  href="/fees"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold ${
                    pathname === "/fees" ? "bg-indigo-50 text-indigo-700" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  View Records
                </Link>
                <Link
                  href="/fees/upload"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold ${
                    pathname === "/fees/upload" ? "bg-indigo-50 text-indigo-700" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Upload Fees
                </Link>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <Link
                href="/vouchers"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-xl text-xs font-semibold ${
                  isVoucherActive ? "bg-purple-50 text-purple-700" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                Vouchers & Billing Portal
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
