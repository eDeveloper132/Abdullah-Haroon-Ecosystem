"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import type { AttendanceSheetRow, AttendanceDailySummary, AttendanceStatus } from "../../types/attendance";
import { getDailyAttendanceApi, saveDailyAttendanceApi } from "../../services/api/attendanceApi";
import { AttendanceStatsCards } from "../../components/attendance/AttendanceStatsCards";
import { AttendanceSheet } from "../../components/attendance/AttendanceSheet";
import { MonthlyAttendanceModal } from "../../components/attendance/MonthlyAttendanceModal";

export default function AttendancePortalPage() {
  const getTodayDate = () => new Date().toISOString().split("T")[0]!;

  const [date, setDate] = useState<string>(getTodayDate());
  const [sheet, setSheet] = useState<AttendanceSheetRow[]>([]);
  const [summary, setSummary] = useState<AttendanceDailySummary>({
    totalActiveTeachers: 0,
    markedCount: 0,
    unmarkedCount: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    leaveCount: 0,
    halfDayCount: 0,
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isMonthlyModalOpen, setIsMonthlyModalOpen] = useState<boolean>(false);

  // Pagination states (Max 10 on PC, 5 on Mobile)
  const [page, setPage] = useState<number>(1);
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

  const loadAttendance = useCallback(async (targetDate: string) => {
    setIsLoading(true);
    try {
      const res = await getDailyAttendanceApi(targetDate);
      if (res.success) {
        setSheet(res.sheet || []);
        setSummary(res.summary);
      } else {
        setSheet([]);
      }
    } catch (err) {
      console.error("Error loading daily attendance:", err);
      setSheet([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance(date);
    setPage(1);
  }, [date, loadAttendance]);

  // Handle in-memory status toggle
  const handleUpdateRowStatus = (teacher_id: string, status: AttendanceStatus) => {
    setSheet((prev) =>
      prev.map((row) => (row.teacher_id === teacher_id ? { ...row, status } : row))
    );

    // Also update summary counts optimistically
    setSummary((prev) => {
      const updatedSheet = sheet.map((r) => (r.teacher_id === teacher_id ? { ...r, status } : r));
      return {
        ...prev,
        presentCount: updatedSheet.filter((r) => r.status === "Present").length,
        absentCount: updatedSheet.filter((r) => r.status === "Absent").length,
        lateCount: updatedSheet.filter((r) => r.status === "Late").length,
        leaveCount: updatedSheet.filter((r) => r.status === "Leave").length,
        halfDayCount: updatedSheet.filter((r) => r.status === "Half-Day").length,
      };
    });
  };

  const handleUpdateRowField = (
    teacher_id: string,
    field: "check_in_time" | "check_out_time" | "remarks",
    value: string
  ) => {
    setSheet((prev) =>
      prev.map((row) => (row.teacher_id === teacher_id ? { ...row, [field]: value } : row))
    );
  };

  // Mark all active teachers present
  const handleMarkAllPresent = () => {
    setSheet((prev) =>
      prev.map((row) => ({
        ...row,
        status: "Present",
        check_in_time: row.check_in_time || "07:45 AM",
        check_out_time: row.check_out_time || "01:30 PM",
      }))
    );
    setSummary((prev) => ({
      ...prev,
      presentCount: sheet.length,
      absentCount: 0,
      lateCount: 0,
      leaveCount: 0,
      halfDayCount: 0,
    }));
  };

  // Save the attendance sheet to backend
  const handleSaveAttendance = async () => {
    if (sheet.length === 0) return;
    setIsSaving(true);
    try {
      const entries = sheet.map((r) => ({
        teacher_id: r.teacher_id,
        teacher_name: r.name,
        designation: r.designation,
        status: r.status,
        check_in_time: r.check_in_time,
        check_out_time: r.check_out_time,
        remarks: r.remarks,
      }));

      const res = await saveDailyAttendanceApi(date, entries);
      if (res.success) {
        alert(`Attendance for ${date} successfully recorded in system.`);
        loadAttendance(date);
      } else {
        alert(res.message || "Failed to save attendance.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  // Client-side slice for paginated sheet rows
  const totalPages = Math.ceil(sheet.length / limit) || 1;
  const paginatedSheet = useMemo(() => {
    const startIndex = (page - 1) * limit;
    return sheet.slice(startIndex, startIndex + limit);
  }, [sheet, page, limit]);

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Daily Stats & Controls Banner */}
        <AttendanceStatsCards
          date={date}
          onDateChange={setDate}
          summary={summary}
          onMarkAllPresent={handleMarkAllPresent}
          onOpenMonthlyModal={() => setIsMonthlyModalOpen(true)}
          isSaving={isSaving}
        />

        {/* Daily Roll Call Sheet */}
        <AttendanceSheet
          sheet={paginatedSheet}
          date={date}
          onUpdateRowStatus={handleUpdateRowStatus}
          onUpdateRowField={handleUpdateRowField}
          onSaveAttendance={handleSaveAttendance}
          isSaving={isSaving}
          page={page}
          totalPages={totalPages}
          totalItems={sheet.length}
          onPageChange={setPage}
        />
      </div>

      {/* Monthly Attendance Summary Modal */}
      <MonthlyAttendanceModal
        isOpen={isMonthlyModalOpen}
        onClose={() => setIsMonthlyModalOpen(false)}
        defaultMonth={date}
      />
    </div>
  );
}
