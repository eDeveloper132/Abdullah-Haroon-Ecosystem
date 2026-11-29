"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const Navbar = () => {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileStudentsOpen, setMobileStudentsOpen] = useState(true);
  const [mobileFeesOpen, setMobileFeesOpen] = useState(true);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout request error:", err);
    }
    window.location.href = "/login";
  };

  // If on login page, show minimal security header
  if (pathname === "/login") {
    return (
      <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md sticky top-0 z-40 shadow-xs print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 flex items-center justify-center text-white font-black text-sm shadow-md shadow-emerald-500/20">
                AH
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-900 leading-tight">
                  Abdullah Haroon School
                </h1>
                <p className="text-[10px] text-slate-500 font-medium tracking-wide">
                  Fee & Student Ecosystem
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                Access Restricted
              </span>
            </div>
          </div>
        </div>
      </header>
    );
  }

  const isStudentActive = pathname.startsWith("/students") || pathname === "/upload";
  const isFeeActive = pathname.startsWith("/fees") || pathname === "/fee-upload";
  const isVoucherActive = pathname.startsWith("/vouchers");
  const isTeacherActive = pathname.startsWith("/teachers");
  const isAttendanceActive = pathname.startsWith("/attendance");
  const isAccountActive = pathname.startsWith("/accounts");
  const isAuditActive = pathname.startsWith("/audit");
  const isDashboardActive = pathname === "/";

  return (
    <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md sticky top-0 z-40 shadow-xs print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between">
          {/* Logo & Brand Identity */}
          <Link
            href="/"
            className="flex items-center gap-3 hover:opacity-95 transition-opacity py-1 group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 flex items-center justify-center text-white font-black text-sm shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform duration-200">
              AH
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-900 leading-tight">
                Abdullah Haroon School
              </h1>
              <p className="text-[10px] text-slate-500 font-medium tracking-wide">
                Fee & Student Ecosystem
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links (md and above) */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2">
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
              <span>Dashboard</span>
            </Link>

            {/* Students Dropdown */}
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
              <div className="absolute top-full left-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 hidden group-hover:block transition-all z-50">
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
                    Search, edit, batch delete & export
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
                    <span>Upload & Add Students</span>
                  </div>
                  <span className="block text-[10px] text-slate-400 font-normal pl-3.5">
                    Excel file, manual form & paste
                  </span>
                </Link>
              </div>
            </div>

            {/* Fee Structures Dropdown */}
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
              <div className="absolute top-full left-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 hidden group-hover:block transition-all z-50">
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
                    Tuition, admission fee & penalties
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
              <span>Vouchers</span>
            </Link>

            {/* Teachers Link */}
            <Link
              href="/teachers"
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                isTeacherActive
                  ? "bg-teal-50 text-teal-800 border border-teal-200 shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Teachers</span>
            </Link>

            {/* Attendance Link */}
            <Link
              href="/attendance"
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                isAttendanceActive
                  ? "bg-blue-50 text-blue-800 border border-blue-200 shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Attendance</span>
            </Link>

            {/* Accounts & Salaries Link */}
            <Link
              href="/accounts"
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                isAccountActive
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Accounts</span>
            </Link>

            {/* Audit Trail Link */}
            <Link
              href="/audit"
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                isAuditActive
                  ? "bg-amber-50 text-amber-800 border border-amber-200 shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <span>Audit</span>
            </Link>

            {/* Logout Action */}
            <div className="h-5 w-px bg-slate-200 mx-1" />
            <button
              onClick={handleLogout}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 hover:border-rose-300 border border-rose-200 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="End active session and logout"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Logout</span>
            </button>
          </nav>

          {/* Mobile Menu Hamburger Button (visible on mobile/tablet) */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl text-rose-700 hover:bg-rose-50 border border-rose-200 transition-all cursor-pointer"
              aria-label="Log out session"
              title="Log Out"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              aria-label="Toggle navigation menu"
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

        {/* Mobile Slide-Down Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200/80 py-4 space-y-4 animate-fadeIn pb-6">
            {/* Dashboard Link */}
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isDashboardActive
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-800 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span>Dashboard Overview</span>
            </Link>

            {/* Students Accordion */}
            <div className="bg-slate-50/80 rounded-2xl p-2.5 border border-slate-200/80">
              <button
                onClick={() => setMobileStudentsOpen(!mobileStudentsOpen)}
                className="w-full flex items-center justify-between text-xs font-bold text-slate-800 p-1 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  <span>Students Module</span>
                </div>
                <svg
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    mobileStudentsOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {mobileStudentsOpen && (
                <div className="grid grid-cols-1 gap-1.5 mt-2 pt-2 border-t border-slate-200/60">
                  <Link
                    href="/students"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between ${
                      pathname === "/students"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-700 hover:bg-white"
                    }`}
                  >
                    <span>View Student Records</span>
                    <span className="text-[10px] opacity-70">Ledger</span>
                  </Link>

                  <Link
                    href="/students/upload"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between ${
                      pathname === "/students/upload" || pathname === "/upload"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-700 hover:bg-white"
                    }`}
                  >
                    <span>Upload / Add Students</span>
                    <span className="text-[10px] opacity-70">3-in-1</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Class Fees Accordion */}
            <div className="bg-slate-50/80 rounded-2xl p-2.5 border border-slate-200/80">
              <button
                onClick={() => setMobileFeesOpen(!mobileFeesOpen)}
                className="w-full flex items-center justify-between text-xs font-bold text-slate-800 p-1 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-600" />
                  <span>Class Fees Module</span>
                </div>
                <svg
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    mobileFeesOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {mobileFeesOpen && (
                <div className="grid grid-cols-1 gap-1.5 mt-2 pt-2 border-t border-slate-200/60">
                  <Link
                    href="/fees"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between ${
                      pathname === "/fees"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "text-slate-700 hover:bg-white"
                    }`}
                  >
                    <span>View Fee Structures</span>
                    <span className="text-[10px] opacity-70">Ledger</span>
                  </Link>

                  <Link
                    href="/fees/upload"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between ${
                      pathname === "/fees/upload" || pathname === "/fee-upload"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "text-slate-700 hover:bg-white"
                    }`}
                  >
                    <span>Upload Fee Structure</span>
                    <span className="text-[10px] opacity-70">3-in-1</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Vouchers & Billing Link */}
            <Link
              href="/vouchers"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isVoucherActive
                  ? "bg-purple-600 text-white shadow-xs"
                  : "text-slate-800 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Vouchers & Billing Portal</span>
            </Link>

            {/* Teachers Link */}
            <Link
              href="/teachers"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isTeacherActive
                  ? "bg-teal-600 text-white shadow-xs"
                  : "text-slate-800 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Teacher Records & Faculty</span>
            </Link>

            {/* Attendance Link */}
            <Link
              href="/attendance"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isAttendanceActive
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-800 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Attendance Portal</span>
            </Link>

            {/* Accounts Link */}
            <Link
              href="/accounts"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isAccountActive
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-800 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Accounts, Salaries & Dues</span>
            </Link>

            {/* Audit Trail Link */}
            <Link
              href="/audit"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isAuditActive
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-slate-800 hover:bg-slate-100"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <span>Audit Trail & Activity</span>
            </Link>

            {/* Mobile Logout Button */}
            <div className="pt-2 border-t border-slate-200/80">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>Log Out Active Session</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
