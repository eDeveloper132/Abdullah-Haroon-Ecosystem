"use client";

import React, { useState, useEffect, useCallback, useTransition } from "react";
import type {
  AuditLogRecord,
  AuditStatsData,
  IntegrityCheckResult,
} from "../../types/audit";
import {
  getAuditLogsApi,
  getAuditStatsApi,
  verifyAuditIntegrityApi,
} from "../../services/api/auditApi";
import { AuditStatsCards } from "../../components/audit/AuditStatsCards";
import { AuditFilterBar } from "../../components/audit/AuditFilterBar";
import { AuditTable } from "../../components/audit/AuditTable";
import { AuditIntegrityModal } from "../../components/audit/AuditIntegrityModal";
import { exportToCsv } from "../../utils/csvExport";
import { getKarachiDateString } from "../../utils/formatters";

export default function AuditPortalPage() {
  const [, startTransition] = useTransition();

  // Data states
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [stats, setStats] = useState<AuditStatsData | null>(null);
  const [integrityResult, setIntegrityResult] = useState<IntegrityCheckResult | null>(null);

  // Filter & pagination states
  const [category, setCategory] = useState<string>("all");
  const [action, setAction] = useState<string>("all");
  const [operator, setOperator] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);

  // Responsive page limit: 5 on mobile view, 10 on desktop view
  const [limit, setLimit] = useState<number>(10);

  // Filter option lists
  const [categoriesList, setCategoriesList] = useState<string[]>([]);
  const [actionsList, setActionsList] = useState<string[]>([]);
  const [operatorsList, setOperatorsList] = useState<string[]>([]);

  // Loading & modal states
  const [isLoadingLogs, setIsLoadingLogs] = useState<boolean>(true);
  const [isLoadingIntegrity, setIsLoadingIntegrity] = useState<boolean>(false);
  const [isIntegrityModalOpen, setIsIntegrityModalOpen] = useState<boolean>(false);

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

  // Fetch Stats once on mount
  useEffect(() => {
    let isMounted = true;
    getAuditStatsApi().then((res) => {
      if (isMounted && res.success && res.stats) {
        setStats(res.stats);
      }
    });

    // Also run initial integrity check silently
    verifyAuditIntegrityApi().then((res) => {
      if (isMounted && res.success && res.result) {
        setIntegrityResult(res.result);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Load audit logs function
  const loadLogs = useCallback(async () => {
    setIsLoadingLogs(true);
    try {
      const res = await getAuditLogsApi({
        category,
        action,
        operator,
        q: searchQuery.trim() || undefined,
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        page,
        limit,
      });

      if (res.success) {
        setLogs(res.data || []);
        setTotalPages(res.totalPages || 1);
        setTotalItems(res.total || 0);

        if (res.categories && res.categories.length > 0) {
          setCategoriesList(res.categories);
        }
        if (res.actions && res.actions.length > 0) {
          setActionsList(res.actions);
        }
        if (res.operators && res.operators.length > 0) {
          setOperatorsList(res.operators);
        }
      } else {
        setLogs([]);
      }
    } catch (err) {
      console.error("Error loading audit logs:", err);
      setLogs([]);
    } finally {
      setIsLoadingLogs(false);
    }
  }, [category, action, operator, searchQuery, fromDate, toDate, page, limit]);

  // Debounced effect for search and filters
  useEffect(() => {
    const timer = setTimeout(() => {
      loadLogs();
    }, 200);

    return () => clearTimeout(timer);
  }, [loadLogs]);

  // Handle filter changes (resets to page 1)
  const handleCategoryChange = (val: string) => {
    setCategory(val);
    setPage(1);
  };

  const handleActionChange = (val: string) => {
    setAction(val);
    setPage(1);
  };

  const handleOperatorChange = (val: string) => {
    setOperator(val);
    setPage(1);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setPage(1);
  };

  const handleFromDateChange = (val: string) => {
    setFromDate(val);
    setPage(1);
  };

  const handleToDateChange = (val: string) => {
    setToDate(val);
    setPage(1);
  };

  const handleResetFilters = () => {
    setCategory("all");
    setAction("all");
    setOperator("all");
    setSearchQuery("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  // Run integrity verification check
  const handleRunIntegrityCheck = async () => {
    setIsLoadingIntegrity(true);
    setIsIntegrityModalOpen(true);
    try {
      const res = await verifyAuditIntegrityApi();
      if (res.success && res.result) {
        setIntegrityResult(res.result);
      }
    } finally {
      setIsLoadingIntegrity(false);
    }
  };

  // Export filtered logs to CSV
  const handleExportCsv = () => {
    if (logs.length === 0) {
      alert("No logs available to export.");
      return;
    }

    const headers = [
      "Timestamp Date",
      "Timestamp Time",
      "Category",
      "Action",
      "Entity Type",
      "Entity ID",
      "Student GR",
      "Student Name",
      "Class",
      "Amount (PKR)",
      "Operator Name",
      "Operator ID",
      "Description",
      "Severity",
    ];

    const rows = logs.map((log) => [
      log.created_date || "",
      log.created_time || "",
      log.action_category || "",
      log.action || "",
      log.entity_type || "",
      log.entity_id || "",
      log.student_gr || "",
      log.student_name || "",
      log.class_name || "",
      log.amount || 0,
      log.operator_name || "",
      log.operator_id || "",
      log.description || "",
      log.severity || "",
    ]);

    exportToCsv(
      `Lady_Nusrat_Haroon_School_Audit_Log_${getKarachiDateString()}.csv`,
      headers,
      rows
    );
  };

  // Trigger browser print
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      {/* Printable Official Header (visible only during window.print()) */}
      <div className="hidden print:block p-6 mb-6 border-b-2 border-slate-900">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-xl font-black text-slate-900 uppercase">
              Lady Nusrat Haroon School Ecosystem
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Official Immutable Audit Trail & Financial Activity Ledger
            </p>
            <p className="text-[10px] text-slate-500 mt-1">
              Supervised under: Muhammad Ahsan Ali (IT Manager & Auditor) | Sir Saleh Muhammad
            </p>
          </div>
          <div className="text-right text-xs">
            <div className="font-bold">Date of Print: {new Date().toLocaleDateString("en-PK")}</div>
            <div className="text-[11px] text-slate-500">Total Filtered Records: {totalItems}</div>
            <div
              className={`text-[10px] font-bold mt-1 ${
                integrityResult?.overallStatus === "VERIFIED_TAMPER_FREE"
                  ? "text-emerald-700"
                  : integrityResult
                  ? "text-rose-700"
                  : "text-slate-500"
              }`}
            >
              Status:{" "}
              {integrityResult?.overallStatus === "VERIFIED_TAMPER_FREE"
                ? "Sequential Integrity Verified"
                : integrityResult
                ? "Sequential Anomaly Detected"
                : "Pending Verification"}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Executive Stats & Integrity Banner */}
        <AuditStatsCards
          stats={stats}
          integrityResult={integrityResult}
          onRunIntegrityCheck={handleRunIntegrityCheck}
          isLoadingIntegrity={isLoadingIntegrity}
        />

        {/* Multi-Dimensional Filter Bar */}
        <AuditFilterBar
          category={category}
          onCategoryChange={handleCategoryChange}
          action={action}
          onActionChange={handleActionChange}
          operator={operator}
          onOperatorChange={handleOperatorChange}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          fromDate={fromDate}
          onFromDateChange={handleFromDateChange}
          toDate={toDate}
          onToDateChange={handleToDateChange}
          categoriesList={categoriesList}
          actionsList={actionsList}
          operatorsList={operatorsList}
          onReset={handleResetFilters}
          onExportCsv={handleExportCsv}
          onPrint={handlePrint}
        />

        {/* Audit Log Table with Mobile Drawer & Responsive Pagination */}
        <AuditTable
          logs={logs}
          isLoading={isLoadingLogs}
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={(newPage) => {
            startTransition(() => {
              setPage(newPage);
            });
          }}
        />
      </div>

      {/* Sequential Integrity Verification Modal */}
      <AuditIntegrityModal
        isOpen={isIntegrityModalOpen}
        onClose={() => setIsIntegrityModalOpen(false)}
        result={integrityResult}
        isLoading={isLoadingIntegrity}
        onRerun={handleRunIntegrityCheck}
      />
    </div>
  );
}
