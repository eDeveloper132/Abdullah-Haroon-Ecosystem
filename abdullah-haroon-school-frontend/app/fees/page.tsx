"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import type { FeeStructureRecord, FeeStatsData } from "../../types/fee";
import { getFeeStructuresApi, getFeeStatsApi, deleteFeeStructureApi } from "../../services/api/feeApi";
import { Navbar } from "../../components/common/Navbar";
import { FeeDatabaseView } from "../../components/fee-upload/FeeDatabaseView";

export default function FeeRecordsPage() {
  const [fees, setFees] = useState<FeeStructureRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [stats, setStats] = useState<FeeStatsData | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchFees(1, search);
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const res = await getFeeStatsApi();
    if (res.success && res.stats) {
      setStats(res.stats);
    }
  };

  const fetchFees = async (targetPage: number = 1, q: string = search) => {
    setLoading(true);
    const res = await getFeeStructuresApi({ page: targetPage, limit: 15, q });
    if (res.success) {
      setFees(res.data);
      setTotal(res.total || res.count || res.data.length);
      setPage(res.page || targetPage);
    }
    setLoading(false);
  };

  const handleDeleteFee = async (id: string, className: string) => {
    const confirmed = confirm(`Are you sure you want to delete fee structure for "${className}"?`);
    if (!confirmed) return;

    setDeletingId(id);
    const res = await deleteFeeStructureApi(id);
    setDeletingId(null);

    if (res.success) {
      fetchFees(page, search);
      fetchStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-zinc-100 to-indigo-50/20 text-slate-900">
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
              Official monthly tuition rates, admission charges, due days, and late fine rules.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/fees/upload"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/20 flex items-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              Upload / Configure Fees
            </Link>
          </div>
        </div>

        {/* Database Table View Component */}
        <FeeDatabaseView
          feeList={fees}
          total={total}
          page={page}
          totalPages={Math.ceil(total / 15) || 1}
          loading={loading}
          search={search}
          stats={stats}
          deletingId={deletingId}
          onSearchChange={(q) => {
            setSearch(q);
            fetchFees(1, q);
          }}
          onPageChange={(p) => fetchFees(p, search)}
          onRefresh={() => {
            fetchFees(page, search);
            fetchStats();
          }}
          onDeleteFee={handleDeleteFee}
        />
      </main>
    </div>
  );
}
