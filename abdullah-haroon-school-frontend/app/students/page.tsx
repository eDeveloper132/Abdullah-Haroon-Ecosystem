"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import type { StudentRecord, StudentStatsData } from "../../types/student";
import {
  getStudentsApi,
  getStudentStatsApi,
  deleteStudentApi,
  batchDeleteStudentsApi,
  toggleStudentStatusApi,
} from "../../services/api/studentApi";
import { PageHeader } from "../../components/common/PageHeader";
import { StudentDatabaseView } from "../../components/student-upload/StudentDatabaseView";
import { EditStudentModal } from "../../components/students/EditStudentModal";
import { StudentLedgerModal } from "../../components/students/StudentLedgerModal";
import { useAuth } from "../../components/common/AuthProvider";
import {
  canMutateStudents,
  canViewStudentFinancials,
  canExportStudents,
} from "../../utils/rbac";

export default function StudentsRecordsPage() {
  const { user } = useAuth();
  const canEdit = canMutateStudents(user?.role);
  const showFinancials = canViewStudentFinancials(user?.role);
  const canExport = canExportStudents(user?.role);
  const canViewLedger = user?.role === "admin" || user?.role === "cashier";
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [search, setSearch] = useState<string>("");
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [loading, setLoading] = useState<boolean>(true);
  const [stats, setStats] = useState<StudentStatsData | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"active" | "left">("active");

  // Edit modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedStudentToEdit, setSelectedStudentToEdit] = useState<StudentRecord | null>(null);

  // Ledger modal state
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [selectedLedgerGr, setSelectedLedgerGr] = useState<string | null>(null);

  useEffect(() => {
    const updateSize = () => {
      const mobile = typeof window !== "undefined" && window.innerWidth < 640;
      setPageSize(mobile ? 5 : 10);
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  useEffect(() => {
    fetchStudents(1, search, activeTab, pageSize, selectedClass, selectedCategory);
    fetchStats();
  }, [activeTab, pageSize, selectedClass, selectedCategory]);

  const fetchStats = async () => {
    const res = await getStudentStatsApi();
    if (res.success && res.stats) {
      setStats(res.stats);
    }
  };

  const fetchStudents = async (
    targetPage: number = 1,
    q: string = search,
    tab: "active" | "left" = activeTab,
    limit: number = pageSize,
    className: string = selectedClass,
    category: string = selectedCategory
  ) => {
    setLoading(true);
    const res = await getStudentsApi({
      page: targetPage,
      limit,
      q,
      status: tab,
      class_name: className !== "all" ? className : undefined,
      student_type: category !== "all" ? category : undefined,
    });
    if (res.success) {
      setStudents(res.data);
      setTotal(res.total ?? 0);
      setPage(res.page ?? targetPage);
    }
    setLoading(false);
  };

  const handleDeleteStudent = async (id: string, name: string, gr: string) => {
    const confirmed = confirm(`Are you sure you want to permanently delete student "${name}" (GR #${gr})?`);
    if (!confirmed) return;

    setDeletingId(id);
    const res = await deleteStudentApi(id);
    setDeletingId(null);

    if (res.success) {
      fetchStudents(page, search, activeTab);
      fetchStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  const handleBatchDeleteStudents = async (ids: string[]) => {
    const res = await batchDeleteStudentsApi(ids);
    if (res.success) {
      fetchStudents(1, search, activeTab);
      fetchStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  const handleOpenEdit = (student: StudentRecord) => {
    setSelectedStudentToEdit(student);
    setIsEditModalOpen(true);
  };

  const handleToggleStatus = async (student: StudentRecord, target: "Active" | "Left") => {
    const actionWord = target === "Left" ? "mark as Left / Inactive" : "reactivate to Active status";
    const confirmed = confirm(`Are you sure you want to ${actionWord} student "${student.student_name}" (GR #${student.gr_number})? All historical fee vouchers and records remain preserved.`);
    if (!confirmed) return;

    const res = await toggleStudentStatusApi(student._id || student.gr_number, target);
    if (res.success) {
      fetchStudents(page, search, activeTab);
      fetchStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  const handleViewLedger = (grNumber: string) => {
    setSelectedLedgerGr(grNumber);
    setIsLedgerOpen(true);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Header & Breadcrumb */}
      <PageHeader
        title={showFinancials ? "Student Master & Admissions Ledger" : "Student Academic Roster"}
        subtitle={
          showFinancials
            ? "Manage official student registrations, individual locked monthly fees, lifecycle states (Active vs. Left), and financial ledgers."
            : "Read-only academic student roster by class and enrollment status for classroom roll call and parent coordination."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Students", href: "/students" },
          { label: "Records" },
        ]}
        actions={
          canEdit ? (
            <Link
              href="/students/upload"
              className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>Upload / Add Students</span>
            </Link>
          ) : undefined
        }
      />

      {/* Database Table View Component */}
      <StudentDatabaseView
        readOnly={!canEdit}
        canViewLedger={canViewLedger}
        hideFinancials={!showFinancials}
        canExport={canExport}
        students={students}
        total={total}
        page={page}
        totalPages={Math.ceil(total / pageSize) || 1}
        loading={loading}
        search={search}
        selectedClass={selectedClass}
        selectedCategory={selectedCategory}
        stats={stats}
        deletingId={deletingId}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setPage(1);
        }}
        onSearchChange={(q) => {
          setSearch(q);
          fetchStudents(1, q, activeTab);
        }}
        onClassChange={(cls) => {
          setSelectedClass(cls);
          setPage(1);
        }}
        onCategoryChange={(cat) => {
          setSelectedCategory(cat);
          setPage(1);
        }}
        onPageChange={(p) => fetchStudents(p, search, activeTab)}
        onRefresh={() => {
          fetchStudents(page, search, activeTab);
          fetchStats();
        }}
        onDeleteStudent={handleDeleteStudent}
        onBatchDeleteStudents={handleBatchDeleteStudents}
        onEditStudent={handleOpenEdit}
        onToggleStatus={handleToggleStatus}
        onViewLedger={handleViewLedger}
      />

      {/* Edit Student Modal */}
      <EditStudentModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        student={selectedStudentToEdit}
        onSuccess={() => {
          fetchStudents(page, search, activeTab);
          fetchStats();
        }}
      />

      {/* Student Fee Ledger Modal (Section 5 View 3) */}
      <StudentLedgerModal
        isOpen={isLedgerOpen}
        onClose={() => setIsLedgerOpen(false)}
        grNumber={selectedLedgerGr}
      />
    </main>
  );
}
