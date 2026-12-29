"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import type { FeeStructureRecord, FeeStatsData } from "../../types/fee";
import {
  getFeeStructuresApi,
  getFeeStatsApi,
  deleteFeeStructureApi,
  batchDeleteFeeStructuresApi,
} from "../../services/api/feeApi";
import { PageHeader } from "../../components/common/PageHeader";
import { FeeDatabaseView } from "../../components/fee-upload/FeeDatabaseView";
import { EditFeeModal } from "../../components/fees/EditFeeModal";
import { useAuth } from "../../components/common/AuthProvider";
import { canMutateFees } from "../../utils/rbac";

export default function FeesRecordsPage() {
  const { user } = useAuth();
  const canEditFees = canMutateFees(user?.role);
  const [feeList, setFeeList] = useState<FeeStructureRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [stats, setStats] = useState<FeeStatsData | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Edit modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedFeeToEdit, setSelectedFeeToEdit] = useState<FeeStructureRecord | null>(null);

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
    fetchFeeList(1, search, pageSize);
    fetchFeeStats();
  }, [pageSize]);

  const fetchFeeStats = async () => {
    const res = await getFeeStatsApi();
    if (res.success && res.stats) {
      setStats(res.stats);
    }
  };

  const fetchFeeList = async (targetPage: number = 1, q: string = search, limit: number = pageSize) => {
    setLoading(true);
    const res = await getFeeStructuresApi({ page: targetPage, limit, q });
    if (res.success) {
      setFeeList(res.data);
      setTotal(res.total ?? 0);
      setPage(res.page ?? targetPage);
    }
    setLoading(false);
  };

  const handleDeleteFee = async (id: string, className: string) => {
    const confirmed = confirm(
      `Are you sure you want to delete the fee structure for class "${className}"?`
    );
    if (!confirmed) return;

    setDeletingId(id);
    const res = await deleteFeeStructureApi(id);
    setDeletingId(null);

    if (res.success) {
      fetchFeeList(page, search);
      fetchFeeStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  const handleBatchDeleteFees = async (ids: string[]) => {
    const res = await batchDeleteFeeStructuresApi(ids);
    if (res.success) {
      fetchFeeList(1, search);
      fetchFeeStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  const handleOpenEdit = (fee: FeeStructureRecord) => {
    setSelectedFeeToEdit(fee);
    setIsEditModalOpen(true);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Header & Breadcrumb */}
      <PageHeader
        title="Class Fee Structures"
        subtitle={
          canEditFees
            ? "View, search, edit, batch delete and export class tuition rates, due dates and late fee penalties."
            : "Official class tuition rates, admission fees, due dates, and late fee penalties (read-only billing reference)."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Class Fees", href: "/fees" },
          { label: "Records" },
        ]}
        actions={
          canEditFees ? (
            <Link
              href="/fees/upload"
              className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>Upload / Add Fee Structure</span>
            </Link>
          ) : undefined
        }
      />

      {/* Database Table View Component */}
      <FeeDatabaseView
        readOnly={!canEditFees}
        feeList={feeList}
        total={total}
        page={page}
        totalPages={Math.ceil(total / pageSize) || 1}
        loading={loading}
        search={search}
        stats={stats}
        deletingId={deletingId}
        onSearchChange={(q) => {
          setSearch(q);
          fetchFeeList(1, q);
        }}
        onPageChange={(p) => fetchFeeList(p, search)}
        onRefresh={() => {
          fetchFeeList(page, search);
          fetchFeeStats();
        }}
        onDeleteFee={handleDeleteFee}
        onBatchDeleteFees={handleBatchDeleteFees}
        onEditFee={handleOpenEdit}
      />

      {/* Edit Fee Structure Modal */}
      <EditFeeModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        feeStructure={selectedFeeToEdit}
        onSuccess={() => {
          fetchFeeList(page, search);
          fetchFeeStats();
        }}
      />
    </main>
  );
}
