"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import type {
  AttendanceSheetRow,
  AttendanceDailySummary,
  AttendanceStatus,
  StudentAttendanceRow,
  StudentAttendanceDailySummary,
  StudentAttendanceStatus,
} from "../../types/attendance";
import {
  getDailyAttendanceApi,
  saveDailyAttendanceApi,
  getStudentAttendanceByClassApi,
  saveStudentAttendanceApi,
} from "../../services/api/attendanceApi";
import { AttendanceStatsCards } from "../../components/attendance/AttendanceStatsCards";
import { AttendanceSheet } from "../../components/attendance/AttendanceSheet";
import { MonthlyAttendanceModal } from "../../components/attendance/MonthlyAttendanceModal";
import { StudentAttendanceStatsCards } from "../../components/attendance/StudentAttendanceStatsCards";
import { StudentAttendanceSheet } from "../../components/attendance/StudentAttendanceSheet";
import { StudentMonthlyAttendanceModal } from "../../components/attendance/StudentMonthlyAttendanceModal";
import { AttendanceExcelUploadModal } from "../../components/attendance/AttendanceExcelUploadModal";
import { useAuth } from "../../components/common/AuthProvider";

export default function AttendancePortalPage() {
  const { user } = useAuth();
  const isTeacherRole = user?.role === "teacher";
  const getTodayDate = () => new Date().toISOString().split("T")[0]!;

  // Active Tab (Teachers are scoped strictly to Student Attendance)
  const [activeTab, setActiveTab] = useState<"teachers" | "students">("teachers");

  useEffect(() => {
    if (isTeacherRole && activeTab !== "students") {
      setActiveTab("students");
    }
  }, [isTeacherRole, activeTab]);

  // Global responsive limit (Max 10 on PC, 5 on Mobile)
  const [limit, setLimit] = useState<number>(10);

  useEffect(() => {
    const updateLimit = () => {
      const isMobile = window.innerWidth < 640;
      setLimit(isMobile ? 5 : 10);
    };

    updateLimit();
    window.addEventListener("resize", updateLimit);
    return () => window.removeEventListener("resize", updateLimit);
  }, []);

  // Shared Excel Upload Modal
  const [isExcelModalOpen, setIsExcelModalOpen] = useState<boolean>(false);

  // ----------------------------------------------------------------
  // TEACHER ATTENDANCE STATE
  // ----------------------------------------------------------------
  const [teacherDate, setTeacherDate] = useState<string>(getTodayDate());
  const [teacherSheet, setTeacherSheet] = useState<AttendanceSheetRow[]>([]);
  const [teacherSummary, setTeacherSummary] = useState<AttendanceDailySummary>({
    totalActiveTeachers: 0,
    markedCount: 0,
    unmarkedCount: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    leaveCount: 0,
    halfDayCount: 0,
  });
  const [isTeacherLoading, setIsTeacherLoading] = useState<boolean>(true);
  const [isTeacherSaving, setIsTeacherSaving] = useState<boolean>(false);
  const [isTeacherMonthlyModalOpen, setIsTeacherMonthlyModalOpen] = useState<boolean>(false);
  const [teacherPage, setTeacherPage] = useState<number>(1);

  const loadTeacherAttendance = useCallback(async (targetDate: string) => {
    setIsTeacherLoading(true);
    try {
      const res = await getDailyAttendanceApi(targetDate);
      if (res.success) {
        setTeacherSheet(res.sheet || []);
        setTeacherSummary(res.summary);
      } else {
        setTeacherSheet([]);
      }
    } catch (err) {
      console.error("Error loading daily teacher attendance:", err);
      setTeacherSheet([]);
    } finally {
      setIsTeacherLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "teachers" && !isTeacherRole && user) {
      loadTeacherAttendance(teacherDate);
      setTeacherPage(1);
    }
  }, [activeTab, teacherDate, isTeacherRole, user, loadTeacherAttendance]);

  const handleUpdateTeacherRowStatus = (teacher_id: string, status: AttendanceStatus) => {
    setTeacherSheet((prev) =>
      prev.map((row) => (row.teacher_id === teacher_id ? { ...row, status } : row))
    );

    setTeacherSummary((prev) => {
      const updated = teacherSheet.map((r) => (r.teacher_id === teacher_id ? { ...r, status } : r));
      return {
        ...prev,
        presentCount: updated.filter((r) => r.status === "Present").length,
        absentCount: updated.filter((r) => r.status === "Absent").length,
        lateCount: updated.filter((r) => r.status === "Late").length,
        leaveCount: updated.filter((r) => r.status === "Leave").length,
        halfDayCount: updated.filter((r) => r.status === "Half-Day").length,
      };
    });
  };

  const handleUpdateTeacherRowField = (
    teacher_id: string,
    field: "check_in_time" | "check_out_time" | "remarks",
    value: string
  ) => {
    setTeacherSheet((prev) =>
      prev.map((row) => (row.teacher_id === teacher_id ? { ...row, [field]: value } : row))
    );
  };

  const handleMarkAllTeachersPresent = () => {
    setTeacherSheet((prev) =>
      prev.map((row) => ({
        ...row,
        status: "Present",
        check_in_time: row.check_in_time || "07:45 AM",
        check_out_time: row.check_out_time || "01:30 PM",
      }))
    );
    setTeacherSummary((prev) => ({
      ...prev,
      presentCount: teacherSheet.length,
      absentCount: 0,
      lateCount: 0,
      leaveCount: 0,
      halfDayCount: 0,
    }));
  };

  const handleSaveTeacherAttendance = async () => {
    if (teacherSheet.length === 0) return;
    setIsTeacherSaving(true);
    try {
      const entries = teacherSheet.map((r) => ({
        teacher_id: r.teacher_id,
        teacher_name: r.name,
        designation: r.designation,
        status: r.status,
        check_in_time: r.check_in_time,
        check_out_time: r.check_out_time,
        remarks: r.remarks,
      }));

      const res = await saveDailyAttendanceApi(teacherDate, entries);
      if (res.success) {
        alert(`Attendance for ${teacherDate} successfully recorded in system.`);
        loadTeacherAttendance(teacherDate);
      } else {
        alert(res.message || "Failed to save attendance.");
      }
    } finally {
      setIsTeacherSaving(false);
    }
  };

  const teacherTotalPages = Math.ceil(teacherSheet.length / limit) || 1;
  const paginatedTeacherSheet = useMemo(() => {
    const startIndex = (teacherPage - 1) * limit;
    return teacherSheet.slice(startIndex, startIndex + limit);
  }, [teacherSheet, teacherPage, limit]);

  // ----------------------------------------------------------------
  // STUDENT ATTENDANCE STATE
  // ----------------------------------------------------------------
  const [studentDate, setStudentDate] = useState<string>(getTodayDate());
  const [studentClass, setStudentClass] = useState<string>("All");
  const [studentSheet, setStudentSheet] = useState<StudentAttendanceRow[]>([]);
  const [studentSummary, setStudentSummary] = useState<StudentAttendanceDailySummary>({
    totalStudents: 0,
    markedCount: 0,
    unmarkedCount: 0,
    presentCount: 0,
    absentCount: 0,
    leaveCount: 0,
    lateCount: 0,
  });
  const [isStudentLoading, setIsStudentLoading] = useState<boolean>(true);
  const [isStudentSaving, setIsStudentSaving] = useState<boolean>(false);
  const [isStudentMonthlyModalOpen, setIsStudentMonthlyModalOpen] = useState<boolean>(false);
  const [studentPage, setStudentPage] = useState<number>(1);

  const loadStudentAttendance = useCallback(
    async (cls: string, targetDate: string) => {
      setIsStudentLoading(true);
      try {
        const res = await getStudentAttendanceByClassApi(cls, targetDate);
        if (res.success) {
          setStudentSheet(res.sheet || []);
          setStudentSummary(res.summary);
        } else {
          setStudentSheet([]);
        }
      } catch (err) {
        console.error("Error loading student attendance:", err);
        setStudentSheet([]);
      } finally {
        setIsStudentLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (activeTab === "students") {
      loadStudentAttendance(studentClass, studentDate);
      setStudentPage(1);
    }
  }, [activeTab, studentClass, studentDate, loadStudentAttendance]);

  const handleUpdateStudentStatus = (gr_number: string, status: StudentAttendanceStatus) => {
    setStudentSheet((prev) =>
      prev.map((row) => (row.gr_number === gr_number ? { ...row, status, is_marked: true } : row))
    );

    setStudentSummary((prev) => {
      const updated = studentSheet.map((r) =>
        r.gr_number === gr_number ? { ...r, status, is_marked: true } : r
      );
      return {
        ...prev,
        presentCount: updated.filter((r) => r.status === "Present").length,
        absentCount: updated.filter((r) => r.status === "Absent").length,
        leaveCount: updated.filter((r) => r.status === "Leave").length,
        lateCount: updated.filter((r) => r.status === "Late").length,
        markedCount: updated.filter((r) => r.is_marked).length,
      };
    });
  };

  const handleUpdateStudentRemarks = (gr_number: string, remarks: string) => {
    setStudentSheet((prev) =>
      prev.map((row) => (row.gr_number === gr_number ? { ...row, remarks } : row))
    );
  };

  const handleMarkAllStudentsPresent = () => {
    setStudentSheet((prev) =>
      prev.map((row) => ({
        ...row,
        status: "Present",
        is_marked: true,
      }))
    );
    setStudentSummary((prev) => ({
      ...prev,
      presentCount: studentSheet.length,
      absentCount: 0,
      leaveCount: 0,
      lateCount: 0,
      markedCount: studentSheet.length,
      unmarkedCount: 0,
    }));
  };

  const handleSaveStudentAttendance = async () => {
    if (studentSheet.length === 0) return;
    setIsStudentSaving(true);
    try {
      const entries = studentSheet.map((r) => ({
        gr_number: r.gr_number,
        student_name: r.student_name,
        class_name: r.class_name,
        section: r.section,
        status: r.status,
        remarks: r.remarks,
      }));

      const res = await saveStudentAttendanceApi(studentDate, studentClass, entries);
      if (res.success) {
        alert(`Student attendance for ${studentDate} successfully recorded in system.`);
        loadStudentAttendance(studentClass, studentDate);
      } else {
        alert(res.message || "Failed to save student attendance.");
      }
    } finally {
      setIsStudentSaving(false);
    }
  };

  const studentTotalPages = Math.ceil(studentSheet.length / limit) || 1;
  const paginatedStudentSheet = useMemo(() => {
    const startIndex = (studentPage - 1) * limit;
    return studentSheet.slice(startIndex, startIndex + limit);
  }, [studentSheet, studentPage, limit]);

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Navigation Tab Bar: Teachers vs Students */}
        <div className="flex items-center justify-between border-b border-slate-200/90 pb-3">
          <div className="flex items-center gap-2">
            {!isTeacherRole && (
              <button
                onClick={() => setActiveTab("teachers")}
                className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === "teachers"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
                }`}
              >
                <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Teacher Attendance</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab("students")}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === "students"
                  ? "bg-teal-800 text-white shadow-sm"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
              }`}
            >
              <svg className="w-4 h-4 text-teal-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
              <span>Student Attendance</span>
            </button>
          </div>

          <button
            onClick={() => setIsExcelModalOpen(true)}
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs shadow-2xs transition-all cursor-pointer"
          >
            <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>Upload via Excel</span>
          </button>
        </div>

        {/* ========================================================= */}
        {/* TAB 1: TEACHER ATTENDANCE */}
        {/* ========================================================= */}
        {activeTab === "teachers" && !isTeacherRole && (
          <div className="space-y-6">
            <AttendanceStatsCards
              date={teacherDate}
              onDateChange={setTeacherDate}
              summary={teacherSummary}
              onMarkAllPresent={handleMarkAllTeachersPresent}
              onOpenMonthlyModal={() => setIsTeacherMonthlyModalOpen(true)}
              onOpenExcelUpload={() => setIsExcelModalOpen(true)}
              isSaving={isTeacherSaving}
            />

            <AttendanceSheet
              sheet={paginatedTeacherSheet}
              date={teacherDate}
              onUpdateRowStatus={handleUpdateTeacherRowStatus}
              onUpdateRowField={handleUpdateTeacherRowField}
              onSaveAttendance={handleSaveTeacherAttendance}
              isSaving={isTeacherSaving}
              page={teacherPage}
              totalPages={teacherTotalPages}
              totalItems={teacherSheet.length}
              onPageChange={setTeacherPage}
            />
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: STUDENT ATTENDANCE */}
        {/* ========================================================= */}
        {activeTab === "students" && (
          <div className="space-y-6">
            <StudentAttendanceStatsCards
              date={studentDate}
              onDateChange={setStudentDate}
              selectedClass={studentClass}
              onClassChange={setStudentClass}
              summary={studentSummary}
              onMarkAllPresent={handleMarkAllStudentsPresent}
              onOpenMonthlyModal={() => setIsStudentMonthlyModalOpen(true)}
              onOpenExcelUpload={() => setIsExcelModalOpen(true)}
              isSaving={isStudentSaving}
            />

            <StudentAttendanceSheet
              sheet={paginatedStudentSheet}
              date={studentDate}
              className={studentClass}
              onUpdateRowStatus={handleUpdateStudentStatus}
              onUpdateRowRemarks={handleUpdateStudentRemarks}
              onSaveAttendance={handleSaveStudentAttendance}
              isSaving={isStudentSaving}
              page={studentPage}
              totalPages={studentTotalPages}
              totalItems={studentSheet.length}
              onPageChange={setStudentPage}
            />
          </div>
        )}
      </div>

      {/* Teacher Monthly Modal */}
      <MonthlyAttendanceModal
        isOpen={isTeacherMonthlyModalOpen}
        onClose={() => setIsTeacherMonthlyModalOpen(false)}
        defaultMonth={teacherDate}
      />

      {/* Student Monthly Modal */}
      <StudentMonthlyAttendanceModal
        isOpen={isStudentMonthlyModalOpen}
        onClose={() => setIsStudentMonthlyModalOpen(false)}
        defaultMonth={studentDate}
        defaultClass={studentClass}
      />

      {/* Unified Excel Import Modal */}
      <AttendanceExcelUploadModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        initialType={activeTab}
        onSuccess={() => {
          if (activeTab === "teachers") {
            loadTeacherAttendance(teacherDate);
          } else {
            loadStudentAttendance(studentClass, studentDate);
          }
        }}
      />
    </div>
  );
}
