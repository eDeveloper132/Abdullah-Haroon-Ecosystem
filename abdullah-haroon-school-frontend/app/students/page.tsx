"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import type { StudentRecord, StudentStatsData } from "../../types/student";
import {
  getStudentsApi,
  getStudentStatsApi,
  deleteStudentApi,
  batchDeleteStudentsApi,
} from "../../services/api/studentApi";
import { PageHeader } from "../../components/common/PageHeader";
import { StudentDatabaseView } from "../../components/student-upload/StudentDatabaseView";
import { EditStudentModal } from "../../components/students/EditStudentModal";

export default function StudentsRecordsPage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [stats, setStats] = useState<StudentStatsData | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Edit modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedStudentToEdit, setSelectedStudentToEdit] = useState<StudentRecord | null>(null);

  useEffect(() => {
    fetchStudents(1, search);
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const res = await getStudentStatsApi();
    if (res.success && res.stats) {
      setStats(res.stats);
    }
  };

  const fetchStudents = async (targetPage: number = 1, q: string = search) => {
    setLoading(true);
    const res = await getStudentsApi({ page: targetPage, limit: 20, q });
    if (res.success) {
      setStudents(res.data);
      setTotal(res.total ?? 0);
      setPage(res.page ?? targetPage);
    }
    setLoading(false);
  };

  const handleDeleteStudent = async (id: string, name: string, gr: string) => {
    const confirmed = confirm(`Are you sure you want to delete student "${name}" (GR #${gr})?`);
    if (!confirmed) return;

    setDeletingId(id);
    const res = await deleteStudentApi(id);
    setDeletingId(null);

    if (res.success) {
      fetchStudents(page, search);
      fetchStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  const handleBatchDeleteStudents = async (ids: string[]) => {
    const res = await batchDeleteStudentsApi(ids);
    if (res.success) {
      fetchStudents(1, search);
      fetchStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  const handleOpenEdit = (student: StudentRecord) => {
    setSelectedStudentToEdit(student);
    setIsEditModalOpen(true);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Header & Breadcrumb */}
      <PageHeader
        title="Student Admissions Ledger"
        subtitle="View, search, edit, batch delete and export registered school students stored in MongoDB."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Students", href: "/students" },
          { label: "Records" },
        ]}
        actions={
          <Link
            href="/students/upload"
            className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            <span>Upload / Add Students</span>
          </Link>
        }
      />

      {/* Database Table View Component */}
      <StudentDatabaseView
        students={students}
        total={total}
        page={page}
        totalPages={Math.ceil(total / 20) || 1}
        loading={loading}
        search={search}
        stats={stats}
        deletingId={deletingId}
        onSearchChange={(q) => {
          setSearch(q);
          fetchStudents(1, q);
        }}
        onPageChange={(p) => fetchStudents(p, search)}
        onRefresh={() => {
          fetchStudents(page, search);
          fetchStats();
        }}
        onDeleteStudent={handleDeleteStudent}
        onBatchDeleteStudents={handleBatchDeleteStudents}
        onEditStudent={handleOpenEdit}
      />

      {/* Edit Student Modal */}
      <EditStudentModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        student={selectedStudentToEdit}
        onSuccess={() => {
          fetchStudents(page, search);
          fetchStats();
        }}
      />
    </main>
  );
}
