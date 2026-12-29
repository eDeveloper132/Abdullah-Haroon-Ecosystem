"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { ROLE_META, canAccessPage, getRoleHomeRoute } from "../../utils/rbac";

export const Navbar = () => {
  const pathname = usePathname();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileStudentsOpen, setMobileStudentsOpen] = useState(true);
  const [mobileFeesOpen, setMobileFeesOpen] = useState(true);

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

  // Minimal security header on /login
  if (pathname === "/login") {
    return (
      <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md sticky top-0 z-40 shadow-xs print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 flex items-center justify-center text-white font-black text-xs tracking-tight shadow-md shadow-emerald-500/20">
                LNH
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-900 leading-tight">
                  Lady Nusrat Haroon School
                </h1>
                <p className="text-[10px] text-slate-500 font-medium tracking-wide">
                  Fee &amp; Student Portal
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

  const role = user?.role;
  const roleMeta = role ? ROLE_META[role] : null;
  const homeHref = role ? getRoleHomeRoute(role) : "/";

  // Role-based visibility checks
  const showDashboard = role ? canAccessPage(role, "/") : false;
  const showStudentPortal = role === "student";
  const showStudents = role ? canAccessPage(role, "/students") : false;
  const showStudentsUpload = role ? canAccessPage(role, "/students/upload") : false;
  const showFees = role ? canAccessPage(role, "/fees") : false;
  const showFeesUpload = role ? canAccessPage(role, "/fees/upload") : false;
  const showVouchers = role ? canAccessPage(role, "/vouchers") : false;
  const showTeachers = role ? canAccessPage(role, "/teachers") : false;
  const showAttendance = role ? canAccessPage(role, "/attendance") : false;
  const showAccounts = role ? canAccessPage(role, "/accounts") : false;
  const showAdminUsers = role ? canAccessPage(role, "/admin/users") : false;

  const isDashboardActive = pathname === "/";
  const isStudentPortalActive = pathname.startsWith("/student-portal");
  const isStudentActive = pathname.startsWith("/students") || pathname === "/upload";
  const isFeeActive = pathname.startsWith("/fees") || pathname === "/fee-upload";
  const isVoucherActive = pathname.startsWith("/vouchers");
  const isTeacherActive = pathname.startsWith("/teachers");
  const isAttendanceActive = pathname.startsWith("/attendance");
  const isAccountActive = pathname.startsWith("/accounts");
  const isAdminUsersActive = pathname.startsWith("/admin/users");

  return (
    <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md sticky top-0 z-40 shadow-xs print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-2">
          {/* Logo & Brand Identity */}
          <Link
            href={homeHref}
            className="flex items-center gap-3 hover:opacity-95 transition-opacity py-1 group shrink-0"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 flex items-center justify-center text-white font-black text-xs tracking-tight shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform duration-200">
              LNH
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-900 leading-tight">
                Lady Nusrat Haroon School
              </h1>
              <p className="text-[10px] text-slate-500 font-medium tracking-wide">
                {roleMeta ? `${roleMeta.label} Portal` : "School Portal"}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links (Role-Filtered) */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-1.5">
            {showDashboard && (
              <Link
                href="/"
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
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
            )}

            {showStudentPortal && (
              <Link
                href="/student-portal"
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  isStudentPortalActive
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                </svg>
                <span>Student Portal</span>
              </Link>
            )}

            {showStudents &&
              (showStudentsUpload ? (
                <div className="relative group">
                  <div
                    className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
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
                        Search, edit, batch delete &amp; export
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
                        <span>Upload &amp; Add Students</span>
                      </div>
                      <span className="block text-[10px] text-slate-400 font-normal pl-3.5">
                        Excel file, manual form &amp; paste
                      </span>
                    </Link>
                  </div>
                </div>
              ) : (
                <Link
                  href="/students"
                  className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    isStudentActive
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                  <span>Students</span>
                </Link>
              ))}

            {showFees && (
              <div className="relative group">
                <div
                  className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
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
                      Tuition, admission fee &amp; penalties
                    </span>
                  </Link>

                  {showFeesUpload && (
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
                        Excel, manual entry &amp; paste
                      </span>
                    </Link>
                  )}
                </div>
              </div>
            )}

            {showVouchers && (
              <Link
                href="/vouchers"
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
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
            )}

            {showTeachers && (
              <Link
                href="/teachers"
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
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
            )}

            {showAttendance && (
              <Link
                href="/attendance"
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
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
            )}

            {showAccounts && (
              <Link
                href="/accounts"
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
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
            )}

            {showAdminUsers && (
              <Link
                href="/admin/users"
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  isAdminUsersActive
                    ? "bg-amber-50 text-amber-800 border border-amber-200 shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <span>Users</span>
              </Link>
            )}

            {/* User Role Pill + Logout */}
            <div className="h-5 w-px bg-slate-200 mx-1" />
            {user && roleMeta && (
              <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
                <span className="font-semibold text-slate-700 max-w-[110px] truncate">
                  {user.name}
                </span>
                <span className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${roleMeta.badgeClass}`}>
                  {roleMeta.label}
                </span>
              </div>
            )}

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

          {/* Mobile Controls */}
          <div className="md:hidden flex items-center gap-2">
            {roleMeta && (
              <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${roleMeta.badgeClass}`}>
                {roleMeta.label}
              </span>
            )}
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

        {/* Mobile Slide-Down Menu Drawer (Role-Filtered) */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200/80 py-4 space-y-3 animate-fadeIn pb-6">
            {user && roleMeta && (
              <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 truncate">{user.name}</span>
                <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${roleMeta.badgeClass}`}>
                  {roleMeta.label}
                </span>
              </div>
            )}

            {showDashboard && (
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isDashboardActive
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span>Dashboard Overview</span>
              </Link>
            )}

            {showStudentPortal && (
              <Link
                href="/student-portal"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isStudentPortalActive
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span>Student Portal &amp; Fee Statement</span>
              </Link>
            )}

            {showStudents &&
              (showStudentsUpload ? (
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
                        <span className="text-[10px] opacity-70">Import</span>
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href="/students"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isStudentActive
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  <span>Student Roster &amp; Records</span>
                </Link>
              ))}

            {showFees && (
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

                    {showFeesUpload && (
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
                        <span className="text-[10px] opacity-70">Import</span>
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}

            {showVouchers && (
              <Link
                href="/vouchers"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isVoucherActive
                    ? "bg-purple-600 text-white shadow-xs"
                    : "text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span>Vouchers &amp; Billing Portal</span>
              </Link>
            )}

            {showTeachers && (
              <Link
                href="/teachers"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isTeacherActive
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span>Teacher Records &amp; Faculty</span>
              </Link>
            )}

            {showAttendance && (
              <Link
                href="/attendance"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isAttendanceActive
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span>{role === "teacher" ? "Student Attendance Roll Call" : "Attendance Portal"}</span>
              </Link>
            )}

            {showAccounts && (
              <Link
                href="/accounts"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isAccountActive
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span>Accounts, Salaries &amp; Dues</span>
              </Link>
            )}

            {showAdminUsers && (
              <Link
                href="/admin/users"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isAdminUsersActive
                    ? "bg-amber-600 text-white shadow-xs"
                    : "text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span>User Accounts &amp; Approvals</span>
              </Link>
            )}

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
