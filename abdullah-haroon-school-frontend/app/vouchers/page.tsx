"use client";

import React, { useState, useEffect } from "react";
import type { FeeVoucherRecord, VoucherMode, VoucherStatsData } from "../../types/voucher";
import {
  generateVouchersApi,
  getVouchersApi,
  getVoucherStatsApi,
  deleteVoucherApi,
  batchDeleteVouchersApi,
  reverseFeeApi,
  getReceiptsApi,
} from "../../services/api/voucherApi";
import { VoucherStatsCards } from "../../components/vouchers/VoucherStatsCards";
import { VoucherTable } from "../../components/vouchers/VoucherTable";
import { Voucher3PartStrip } from "../../components/vouchers/Voucher3PartStrip";
import { FeeCollectionModal } from "../../components/vouchers/FeeCollectionModal";
import { ReceiptSlipModal } from "../../components/vouchers/ReceiptSlipModal";
import { CreateSingleVoucherModal } from "../../components/vouchers/CreateSingleVoucherModal";
import { ReceiptsTable } from "../../components/vouchers/ReceiptsTable";
import { StudentLedgerModal } from "../../components/students/StudentLedgerModal";
import { getKarachiMonthString } from "../../utils/formatters";
import { SCHOOL_CLASSES } from "../../utils/classes";
import { useAuth } from "../../components/common/AuthProvider";
import { canManageVoucherDestructive } from "../../utils/rbac";

const getDefaultMonth = (): string => getKarachiMonthString();

export default function VouchersPage() {
  const { user } = useAuth();
  const canDestructive = canManageVoucherDestructive(user?.role);
  const [billingMonth, setBillingMonth] = useState<string>(getDefaultMonth());
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"pending" | "receipts" | "ledger-lookup" | "print-preview">("pending");
  const [ledgerModalGr, setLedgerModalGr] = useState<string | null>(null);
  const [isLedgerModalOpen, setIsLedgerModalOpen] = useState<boolean>(false);
  const [searchGrInput, setSearchGrInput] = useState<string>("");

  const [vouchers, setVouchers] = useState<FeeVoucherRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [stats, setStats] = useState<VoucherStatsData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [generating, setGenerating] = useState<boolean>(false);
  const [bulkMode, setBulkMode] = useState<VoucherMode>("gross");
  const [generationMsg, setGenerationMsg] = useState<string>("");

  // Receipts tab state
  const [receipts, setReceipts] = useState<FeeVoucherRecord[]>([]);
  const [receiptsTotal, setReceiptsTotal] = useState<number>(0);
  const [receiptsPage, setReceiptsPage] = useState<number>(1);
  const [receiptsTotalPages, setReceiptsTotalPages] = useState<number>(1);
  const [receiptsLoading, setReceiptsLoading] = useState<boolean>(false);
  const [reversingId, setReversingId] = useState<string | null>(null);

  // Print view state (single voucher or all filtered vouchers)
  const [voucherToPrint, setVoucherToPrint] = useState<FeeVoucherRecord | null>(null);
  const [printBatchVouchers, setPrintBatchVouchers] = useState<FeeVoucherRecord[] | null>(null);
  const [isLoadingPrintBatch, setIsLoadingPrintBatch] = useState<boolean>(false);

  // Modals
  const [isCollectModalOpen, setIsCollectModalOpen] = useState<boolean>(false);
  const [voucherToCollect, setVoucherToCollect] = useState<FeeVoucherRecord | null>(null);

  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);
  const [voucherForReceipt, setVoucherForReceipt] = useState<FeeVoucherRecord | null>(null);

  const [isCreateSingleModalOpen, setIsCreateSingleModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    const initialSize = isMobile ? 5 : 10;
    setPageSize(initialSize);

    const handleResize = () => {
      const mobile = window.innerWidth < 640;
      const newSize = mobile ? 5 : 10;
      setPageSize((prev) => (prev !== newSize ? newSize : prev));
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (activeTab === "receipts") {
      loadReceipts(1, searchQuery, pageSize);
    } else if (activeTab === "pending" || activeTab === "print-preview") {
      loadVouchers(1, searchQuery, pageSize);
    }
    loadStats();
  }, [billingMonth, selectedClass, selectedStatus, activeTab, pageSize]);

  const loadVouchers = async (targetPage: number = 1, query: string = searchQuery, limit: number = pageSize) => {
    setLoading(true);
    const res = await getVouchersApi({
      billingMonth,
      class_name: selectedClass,
      status: selectedStatus,
      q: query,
      page: targetPage,
      limit,
    });
    if (res.success) {
      setVouchers(res.data);
      setTotalCount(res.total || res.data.length);
      setPage(res.page || targetPage);
      setTotalPages(res.totalPages || Math.ceil((res.total || 1) / limit) || 1);
    }
    setLoading(false);
  };

  const loadReceipts = async (targetPage: number = 1, query: string = searchQuery, limit: number = pageSize) => {
    setReceiptsLoading(true);
    const res = await getReceiptsApi({
      billingMonth,
      q: query,
      page: targetPage,
      limit,
    });
    if (res.success) {
      setReceipts(res.data);
      setReceiptsTotal(res.total || res.data.length);
      setReceiptsPage(res.page || targetPage);
      setReceiptsTotalPages(res.totalPages || Math.ceil((res.total || 1) / limit) || 1);
    }
    setReceiptsLoading(false);
  };

  const loadStats = async () => {
    const res = await getVoucherStatsApi(billingMonth);
    if (res.success && res.stats) {
      setStats(res.stats);
    }
  };

  const handleDeleteVoucher = async (id: string, voucherNo: string, studentName: string) => {
    const confirmed = confirm(`Are you sure you want to delete Voucher #${voucherNo} for ${studentName}?`);
    if (!confirmed) return;

    setDeletingId(id);
    const res = await deleteVoucherApi(id);
    setDeletingId(null);

    if (res.success) {
      loadVouchers(page, searchQuery);
      loadStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  const handleBatchDeleteVouchers = async (ids: string[]) => {
    const res = await batchDeleteVouchersApi(ids);
    if (res.success) {
      loadVouchers(1, searchQuery);
      loadStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  const handleReversePayment = async (voucher: FeeVoucherRecord) => {
    const reason = prompt(
      `Enter reason for reversing payment for Receipt #${voucher.receipt_no} (${voucher.student_name}):`,
      "Accidental cashier entry / Student request"
    );
    if (!reason) return;

    setReversingId(voucher._id);
    const res = await reverseFeeApi({
      target: voucher.voucher_no,
      reason,
      operatorId: "ADMIN",
    });
    setReversingId(null);

    if (res.success) {
      alert(res.message);
      loadReceipts(receiptsPage, searchQuery);
      loadVouchers(page, searchQuery);
      loadStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  // Step 3: Trigger One-Click Bulk Monthly Voucher Generation (Month Only or Gross)
  const handleBulkGenerate = async () => {
    const modeDesc =
      bulkMode === "month_only"
        ? `SPECIFIED MONTH ONLY (${billingMonth} tuition only, excluding prior unpaid arrears)`
        : `GROSS CONSOLIDATED (${billingMonth} tuition + all prior pending unpaid months)`;
    const confirmGen = confirm(
      `Generate ${modeDesc} vouchers for all active students for billing cycle "${billingMonth}"?`
    );
    if (!confirmGen) return;

    setGenerating(true);
    setGenerationMsg("");

    const res = await generateVouchersApi({
      billingMonth,
      voucher_mode: bulkMode,
      userId: "ADMIN",
    });

    setGenerating(false);
    if (res.success) {
      setGenerationMsg(res.message);
      loadVouchers();
      loadStats();
    } else {
      alert("Error: " + res.message);
    }
  };

  const handlePrintAll = async () => {
    setVoucherToPrint(null);
    setActiveTab("print-preview");
    setIsLoadingPrintBatch(true);
    try {
      const res = await getVouchersApi({
        billingMonth,
        class_name: selectedClass !== "all" ? selectedClass : undefined,
        status: selectedStatus !== "all" ? selectedStatus : undefined,
        q: searchQuery.trim() || undefined,
        page: 1,
        limit: 1000,
      });
      if (res.success && Array.isArray(res.data)) {
        setPrintBatchVouchers(res.data);
      } else {
        setPrintBatchVouchers(vouchers);
      }
    } finally {
      setIsLoadingPrintBatch(false);
    }
    setTimeout(() => {
      window.print();
    }, 350);
  };

  const handlePrintSingle = (v: FeeVoucherRecord) => {
    setPrintBatchVouchers(null);
    setVoucherToPrint(v);
    setActiveTab("print-preview");
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const handleOpenReceiptSlip = (v: FeeVoucherRecord) => {
    setVoucherForReceipt(v);
    setIsReceiptModalOpen(true);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Title & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Fee Voucher & Billing Management
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated monthly billing, arrears roll-over, 3-part strip voucher printing, and digital fee collection.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Bulk Generation Mode Toggle: Month Only vs Gross */}
            <div className="inline-flex items-center rounded-xl border border-slate-300 bg-slate-100 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setBulkMode("month_only")}
                className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  bulkMode === "month_only"
                    ? "bg-white text-blue-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="Generate vouchers for the selected month only (PKR 0 carried-forward arrears)"
              >
                Month Only
              </button>
              <button
                type="button"
                onClick={() => setBulkMode("gross")}
                className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  bulkMode === "gross"
                    ? "bg-white text-emerald-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="Generate gross vouchers consolidating the selected month plus all prior unpaid pending months"
              >
                Gross (With Pending)
              </button>
            </div>

            <button
              onClick={() => setIsCreateSingleModalOpen(true)}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 rounded-xl text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              Issue Single Voucher
            </button>

            <button
              onClick={handleBulkGenerate}
              disabled={generating}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <svg className={`w-3.5 h-3.5 ${generating ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              {generating
                ? "Generating..."
                : bulkMode === "month_only"
                ? "Bulk Generate (Month Only)"
                : "Bulk Generate (Gross)"}
            </button>

            <button
              onClick={() => {
                setVoucherToCollect(null);
                setIsCollectModalOpen(true);
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold transition-all shadow-md flex items-center gap-2 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              Cashier Desk
            </button>
          </div>
        </div>

        {generationMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800 flex items-center justify-between print:hidden">
            <span>✓ {generationMsg}</span>
            <button onClick={() => setGenerationMsg("")} className="text-emerald-600 hover:text-emerald-900 cursor-pointer">✕</button>
          </div>
        )}

        {/* 5 Stats Cards */}
        <VoucherStatsCards stats={stats} />

        {/* Filter Bar & Tabs */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setActiveTab("pending")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "pending"
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                1. Pending Dues & Vouchers
              </button>
              <button
                onClick={() => setActiveTab("receipts")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "receipts"
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                2. Paid Records & Receipts
              </button>
              <button
                onClick={() => setActiveTab("ledger-lookup")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "ledger-lookup"
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                3. Student Fee Ledger Lookup
              </button>
              <button
                onClick={() => {
                  setVoucherToPrint(null);
                  setActiveTab("print-preview");
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "print-preview"
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                4. 3-Part Strip Printable Vouchers
              </button>
            </div>

            {activeTab === "print-preview" && vouchers.length > 0 && (
              <button
                onClick={() => window.print()}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print Now
              </button>
            )}
          </div>

          {/* Filters row */}
          {activeTab !== "ledger-lookup" && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-0.5">Billing Month</label>
                <input
                  type="month"
                  value={billingMonth}
                  onChange={(e) => setBillingMonth(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-800"
                />
              </div>

              {activeTab !== "receipts" && (
                <>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-0.5">Filter Class</label>
                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-800"
                    >
                      <option value="all">All Classes</option>
                      {SCHOOL_CLASSES.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-0.5">Payment Status</label>
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-800"
                    >
                      <option value="all">All Statuses</option>
                      <option value="Unpaid">Unpaid</option>
                      <option value="Partial">Partial</option>
                      <option value="Paid">Paid</option>
                      <option value="Exempt">Exempt (Orphanage)</option>
                    </select>
                  </div>
                </>
              )}

              <div className={activeTab === "receipts" ? "col-span-3" : ""}>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-0.5">
                  {activeTab === "receipts" ? "Search Receipt # / GR # / Student / Staff" : "Search GR / Name / Voucher"}
                </label>
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (activeTab === "receipts") {
                      loadReceipts(1, val);
                    } else {
                      loadVouchers(1, val);
                    }
                  }}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800"
                />
              </div>
            </div>
          )}
        </div>

        {/* Tab 1: Pending Dues & Vouchers Table */}
        {activeTab === "pending" && (
          <VoucherTable
            vouchers={vouchers}
            total={totalCount}
            page={page}
            totalPages={totalPages}
            loading={loading}
            deletingId={deletingId}
            onPageChange={(p) => loadVouchers(p, searchQuery)}
            onSelectVoucherForPrint={handlePrintSingle}
            onSelectVoucherForCollect={(v) => {
              setVoucherToCollect(v);
              setIsCollectModalOpen(true);
            }}
            onDeleteVoucher={canDestructive ? handleDeleteVoucher : undefined}
            onBatchDeleteVouchers={canDestructive ? handleBatchDeleteVouchers : undefined}
            onViewReceipt={handleOpenReceiptSlip}
            onViewLedger={(gr) => {
              setLedgerModalGr(gr);
              setIsLedgerModalOpen(true);
            }}
          />
        )}

        {/* Tab 2: Official Receipts Ledger */}
        {activeTab === "receipts" && (
          <ReceiptsTable
            receipts={receipts}
            total={receiptsTotal}
            page={receiptsPage}
            totalPages={receiptsTotalPages}
            loading={receiptsLoading}
            reversingId={reversingId}
            canReverse={canDestructive}
            onPageChange={(p) => loadReceipts(p, searchQuery)}
            onPrintReceipt={handleOpenReceiptSlip}
            onReversePayment={handleReversePayment}
          />
        )}

        {/* Tab 3: Individual Student Fee Statement Lookup */}
        {activeTab === "ledger-lookup" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Individual Student Fee Statement Lookup</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter any student&apos;s unique GR Number to view their complete official ledger, agreed monthly fee, all billed vouchers, payments made, and current balance due.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                Student Ledger
              </span>
            </div>

            <div className="max-w-xl flex flex-col sm:flex-row items-center gap-3">
              <input
                type="text"
                placeholder="Enter Student GR Number (e.g. 1045)..."
                value={searchGrInput}
                onChange={(e) => setSearchGrInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchGrInput.trim()) {
                    setLedgerModalGr(searchGrInput.trim());
                    setIsLedgerModalOpen(true);
                  }
                }}
                className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <button
                onClick={() => {
                  if (!searchGrInput.trim()) {
                    alert("Please enter a student GR Number to lookup their fee statement.");
                    return;
                  }
                  setLedgerModalGr(searchGrInput.trim());
                  setIsLedgerModalOpen(true);
                }}
                className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                View Statement
              </button>
            </div>

            <div className="bg-slate-50/70 rounded-xl p-4 border border-slate-200/80 text-xs text-slate-600 space-y-2">
              <div className="font-semibold text-slate-800">Quick Tips for Fee Statements:</div>
              <ul className="list-disc list-inside space-y-1 text-slate-600">
                <li>You can also click the <strong>Ledger</strong> icon next to any student in the <strong>Pending Dues & Vouchers</strong> table to instantly open their statement.</li>
                <li>Statements display agreed monthly fee, all chronological vouchers generated, payments received with staff attribution, and live outstanding balances.</li>
                <li>Statements can be printed directly with the <strong>Print Official Statement</strong> button inside the viewer.</li>
              </ul>
            </div>
          </div>
        )}

        {/* Tab 4: 3-Part Strip Printable View */}
        {activeTab === "print-preview" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-emerald-50 p-3.5 rounded-xl border border-emerald-200 text-xs text-emerald-800 print:hidden">
              <span>
                Standard 3-Part Strip Layout (Bank Copy, School Copy, Student Copy). Sorted class-wise as per specification.
              </span>
              <button
                onClick={handlePrintAll}
                disabled={isLoadingPrintBatch}
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold cursor-pointer disabled:opacity-50"
              >
                {isLoadingPrintBatch ? "Loading All..." : `Print All (${printBatchVouchers ? printBatchVouchers.length : totalCount})`}
              </button>
            </div>

            {voucherToPrint ? (
              <Voucher3PartStrip voucher={voucherToPrint} />
            ) : (printBatchVouchers ?? vouchers).length === 0 ? (
              <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
                No vouchers to display. Select a billing month or generate vouchers.
              </div>
            ) : (
              (printBatchVouchers ?? vouchers).map((v) => <Voucher3PartStrip key={v._id} voucher={v} />)
            )}
          </div>
        )}

      {/* Fee Collection & Digital Receipt Modal */}
      <FeeCollectionModal
        isOpen={isCollectModalOpen}
        onClose={() => setIsCollectModalOpen(false)}
        initialVoucher={voucherToCollect}
        onSuccess={() => {
          loadVouchers();
          loadReceipts();
          loadStats();
        }}
      />

      {/* Official Receipt Slip Modal (Printable) */}
      <ReceiptSlipModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        voucher={voucherForReceipt}
      />

      {/* Issue Single Voucher Modal */}
      <CreateSingleVoucherModal
        isOpen={isCreateSingleModalOpen}
        onClose={() => setIsCreateSingleModalOpen(false)}
        defaultMonth={billingMonth}
        onSuccess={() => {
          loadVouchers();
          loadStats();
        }}
      />

      {/* Student Individual Fee Statement Modal */}
      <StudentLedgerModal
        isOpen={isLedgerModalOpen}
        onClose={() => setIsLedgerModalOpen(false)}
        grNumber={ledgerModalGr}
      />
    </main>
  );
}
