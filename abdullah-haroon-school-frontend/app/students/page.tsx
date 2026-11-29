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
import { Navbar } from "../../components/common/Navbar";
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-zinc-100 to-emerald-50/20 text-slate-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Header & Breadcrumb */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Link href="/" className="hover:text-slate-800">Dashboard</Link>
              <span>/</span>
              <span className="text-slate-800 font-semibold">Students</span>
              <span>/</span>
              <span>Records</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Student Admissions Ledger
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              View, search, batch delete, edit and manage registered school students.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/students/upload"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              Upload / Add Students
            </Link>
          </div>
        </div>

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
      </main>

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
    </div>
  );
}
