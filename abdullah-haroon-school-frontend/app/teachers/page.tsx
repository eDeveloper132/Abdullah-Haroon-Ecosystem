"use client";

import React, { useState, useEffect, useCallback, useTransition } from "react";
import type { TeacherRecord, TeacherStatsData } from "../../types/teacher";
import {
  getTeachersApi,
  getTeacherStatsApi,
  createTeacherApi,
  updateTeacherApi,
  toggleTeacherStatusApi,
  deleteTeacherApi,
} from "../../services/api/teacherApi";
import { TeacherStatsCards } from "../../components/teachers/TeacherStatsCards";
import { TeacherFilterBar } from "../../components/teachers/TeacherFilterBar";
import { TeacherTable } from "../../components/teachers/TeacherTable";
import { TeacherModal } from "../../components/teachers/TeacherModal";
import { TeacherExcelUploadModal } from "../../components/teachers/TeacherExcelUploadModal";

export default function TeachersPortalPage() {
  const [, startTransition] = useTransition();

  // Data states
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [stats, setStats] = useState<TeacherStatsData | null>(null);

  // Filter & pagination states
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [designation, setDesignation] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Responsive page limit: 5 on mobile view, 10 on desktop view
  const [limit, setLimit] = useState(10);

  // Loading & modal states
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [selectedTeacherForEdit, setSelectedTeacherForEdit] = useState<TeacherRecord | null>(null);

  // Detect mobile screen width to enforce Rule: max 10 on PC, 5 on mobile
  useEffect(() => {
    const updateLimit = () => {
      const isMobile = window.innerWidth < 640;
      setLimit(isMobile ? 5 : 10);
    };

    updateLimit();
    window.addEventListener("resize", updateLimit);
    return () => window.removeEventListener("resize", updateLimit);
  }, []);

  const loadStats = useCallback(async () => {
    const res = await getTeacherStatsApi();
    if (res.success && res.stats) {
      setStats(res.stats);
    }
  }, []);

  const loadTeachers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getTeachersApi({
        page,
        limit,
        q: searchQuery.trim() || undefined,
        status: status !== "all" ? status : undefined,
        designation: designation !== "all" ? designation : undefined,
      });

      if (res.success) {
        setTeachers(res.data || []);
        setTotalPages(res.totalPages || 1);
        setTotalItems(res.total || 0);
      } else {
        setTeachers([]);
      }
    } catch (err) {
      console.error("Error loading teachers:", err);
      setTeachers([]);
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, searchQuery, status, designation]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTeachers();
    }, 200);

    return () => clearTimeout(timer);
  }, [loadTeachers]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setPage(1);
  };

  const handleStatusChange = (val: string) => {
    setStatus(val);
    setPage(1);
  };

  const handleDesignationChange = (val: string) => {
    setDesignation(val);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatus("all");
    setDesignation("all");
    setPage(1);
  };

  const handleOpenAddModal = () => {
    setSelectedTeacherForEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (teacher: TeacherRecord) => {
    setSelectedTeacherForEdit(teacher);
    setIsModalOpen(true);
  };

  const handleSubmitTeacher = async (data: Partial<TeacherRecord>): Promise<boolean> => {
    if (selectedTeacherForEdit) {
      const res = await updateTeacherApi(selectedTeacherForEdit._id, data);
      if (res.success) {
        loadTeachers();
        loadStats();
        return true;
      }
      alert(res.message || "Failed to update teacher");
      return false;
    } else {
      const res = await createTeacherApi(data);
      if (res.success) {
        loadTeachers();
        loadStats();
        return true;
      }
      alert(res.message || "Failed to create teacher");
      return false;
    }
  };

  const handleToggleStatus = async (id: string, newStatus: "Active" | "Left") => {
    const confirmMsg =
      newStatus === "Left"
        ? "Are you sure you want to mark this faculty member as Left? Historical salary records and attendance will be preserved."
        : "Reactivate this teacher to Active faculty?";
    if (!window.confirm(confirmMsg)) return;

    const res = await toggleTeacherStatusApi(id, newStatus);
    if (res.success) {
      loadTeachers();
      loadStats();
    } else {
      alert(res.message || "Failed to update status");
    }
  };

  const handleDeleteTeacher = async (id: string, name: string) => {
    if (!window.confirm(`Permanently delete teacher record for "${name}"? This action is audited.`)) {
      return;
    }

    const res = await deleteTeacherApi(id);
    if (res.success) {
      loadTeachers();
      loadStats();
    } else {
      alert(res.message || "Failed to delete teacher");
    }
  };

  const handleExportCsv = () => {
    if (teachers.length === 0) {
      alert("No teacher records to export.");
      return;
    }

    const headers = [
      "Teacher ID",
      "Full Name",
      "Father / Husband Name",
      "CNIC",
      "Phone",
      "Email",
      "Designation",
      "Subject Specialization",
      "Assigned Classes",
      "Monthly Base Salary (PKR)",
      "Status",
      "Bank / Payment Info",
      "Joining Date",
    ];

    const rows = teachers.map((t) => [
      `"${t.teacher_id}"`,
      `"${t.name.replace(/"/g, '""')}"`,
      `"${(t.father_or_husband_name || "").replace(/"/g, '""')}"`,
      `"${t.cnic || ""}"`,
      `"${t.phone || ""}"`,
      `"${t.email || ""}"`,
      `"${t.designation || ""}"`,
      `"${t.subject_specialization || ""}"`,
      `"${(t.assigned_classes || []).join("; ")}"`,
      t.monthly_base_salary || 0,
      `"${t.status}"`,
      `"${(t.bank_account_info || "").replace(/"/g, '""')}"`,
      `"${t.joining_date ? new Date(t.joining_date).toISOString().split("T")[0] : ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const today = new Date().toISOString().split("T")[0];
    link.setAttribute("download", `Abdullah_Haroon_School_Teachers_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Stats Cards Banner */}
        <TeacherStatsCards stats={stats} onAddTeacher={handleOpenAddModal} />

        {/* Filter & Action Bar */}
        <TeacherFilterBar
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          status={status}
          onStatusChange={handleStatusChange}
          designation={designation}
          onDesignationChange={handleDesignationChange}
          onReset={handleResetFilters}
          onAddTeacher={handleOpenAddModal}
          onExportCsv={handleExportCsv}
          onUploadExcel={() => setIsExcelModalOpen(true)}
        />

        {/* Teacher Records Table */}
        <TeacherTable
          teachers={teachers}
          isLoading={isLoading}
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={(newPage) => {
            startTransition(() => {
              setPage(newPage);
            });
          }}
          onEdit={handleOpenEditModal}
          onToggleStatus={handleToggleStatus}
          onDelete={handleDeleteTeacher}
        />
      </div>

      {/* Add / Edit Teacher Modal */}
      <TeacherModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitTeacher}
        teacher={selectedTeacherForEdit}
      />

      {/* Bulk Upload Excel Modal */}
      <TeacherExcelUploadModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        onSuccess={() => {
          loadTeachers();
          loadStats();
        }}
      />
    </div>
  );
}
