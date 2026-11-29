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
import { Navbar } from "../../components/common/Navbar";
import { FeeDatabaseView } from "../../components/fee-upload/FeeDatabaseView";
import { EditFeeModal } from "../../components/fees/EditFeeModal";

export default function FeesRecordsPage() {
  const [feeList, setFeeList] = useState<FeeStructureRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [stats, setStats] = useState<FeeStatsData | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Edit modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedFeeToEdit, setSelectedFeeToEdit] = useState<FeeStructureRecord | null>(null);

  useEffect(() => {
    fetchFeeList(1, search);
    fetchFeeStats();
  }, []);

  const fetchFeeStats = async () => {
    const res = await getFeeStatsApi();
    if (res.success && res.stats) {
      setStats(res.stats);
    }
  };

  const fetchFeeList = async (targetPage: number = 1, q: string = search) => {
    setLoading(true);
    const res = await getFeeStructuresApi({ page: targetPage, limit: 20, q });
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-zinc-100 to-emerald-50/20 text-slate-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Header & Breadcrumb */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Link href="/" className="hover:text-slate-800">Dashboard</Link>
              <span>/</span>
              <span className="text-slate-800 font-semibold">Class Fees</span>
              <span>/</span>
              <span>Records</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Class Fee Structures
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              View, search, edit, batch delete and export class rates and penalty policies.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/fees/upload"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              Upload / Add Fee Structure
            </Link>
          </div>
        </div>

        {/* Database Table View Component */}
        <FeeDatabaseView
          feeList={feeList}
          total={total}
          page={page}
          totalPages={Math.ceil(total / 20) || 1}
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
      </main>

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
    </div>
  );
}
