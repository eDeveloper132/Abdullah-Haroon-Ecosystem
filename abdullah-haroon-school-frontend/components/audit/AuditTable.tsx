"use client";

import React, { useState } from "react";
import type { AuditLogRecord } from "../../types/audit";
import { MobileTableDrawer } from "../common/MobileTableDrawer";
import { PaginationControls } from "../common/PaginationControls";

interface AuditTableProps {
  logs: AuditLogRecord[];
  isLoading: boolean;
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (newPage: number) => void;
}

export const AuditTable: React.FC<AuditTableProps> = ({
  logs,
  isLoading,
  page,
  totalPages,
  totalItems,
  onPageChange,
}) => {
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);

  const getCategoryBadgeClass = (cat: string) => {
    switch (cat?.toLowerCase()) {
      case "financial":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "billing":
        return "bg-purple-50 text-purple-800 border-purple-200";
      case "student_lifecycle":
        return "bg-blue-50 text-blue-800 border-blue-200";
      case "administrative":
        return "bg-slate-100 text-slate-800 border-slate-200";
      case "security":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "faculty":
        return "bg-indigo-50 text-indigo-800 border-indigo-200";
      case "attendance":
        return "bg-teal-50 text-teal-800 border-teal-200";
      case "payroll":
        return "bg-cyan-50 text-cyan-800 border-cyan-200";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  const getSeverityBadgeClass = (sev: string) => {
    switch (sev?.toLowerCase()) {
      case "success":
        return "bg-emerald-100 text-emerald-800";
      case "warning":
        return "bg-amber-100 text-amber-800";
      case "critical":
        return "bg-red-100 text-red-800 font-bold";
      case "info":
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const formatPkr = (val: number | undefined) => {
    if (!val || val === 0) return "-";
    return `PKR ${val.toLocaleString("en-PK")}`;
  };

  const formatTimestamp = (log: AuditLogRecord) => {
    if (log.created_date && log.created_time) {
      return `${log.created_date} ${log.created_time}`;
    }
    if (log.createdAt) {
      try {
        const d = new Date(log.createdAt);
        return d.toISOString().replace("T", " ").substring(0, 19);
      } catch {
        return log.createdAt;
      }
    }
    return "-";
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
      {/* Table Title Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50">
        <div>
          <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>Immutable Audit Log Records</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 text-[10px] font-bold">
              {totalItems.toLocaleString()} Total
            </span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Chronological ledger of user activity, billing operations, and student records.
          </p>
        </div>
        <div className="text-[11px] text-slate-400 font-medium">
          Showing page {page} of {totalPages}
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="p-8 text-center space-y-3">
          <div className="inline-block w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading official audit log records...</p>
        </div>
      ) : logs.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h4 className="text-sm font-bold text-slate-800">No Audit Records Found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No system activity logs matched the specified filters. Try selecting a broader date range or clearing filters.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table View (hidden on mobile, sm:block) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 px-3">Entity / Reference</th>
                  <th className="py-3 px-3">Student / Subject</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 px-3">Operator</th>
                  <th className="py-3 px-4 text-center">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {logs.map((log) => (
                  <tr
                    key={log._id}
                    onClick={() => setSelectedLog(log)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                  >
                    {/* Timestamp */}
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {formatTimestamp(log)}
                    </td>

                    {/* Category */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold ${getCategoryBadgeClass(String(log.action_category))}`}>
                        {String(log.action_category).replace("_", " ")}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-3 px-3 font-semibold text-slate-800 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          log.severity === "Success" ? "bg-emerald-500" :
                          log.severity === "Warning" ? "bg-amber-500" :
                          log.severity === "Critical" ? "bg-red-500" : "bg-blue-500"
                        }`} />
                        <span>{log.action.replace(/_/g, " ")}</span>
                      </div>
                    </td>

                    {/* Entity / Reference */}
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      <span className="font-semibold text-slate-800">{log.entity_id || "-"}</span>
                      {log.entity_type && (
                        <span className="text-[10px] text-slate-400 block">{log.entity_type}</span>
                      )}
                    </td>

                    {/* Student / Subject */}
                    <td className="py-3 px-3">
                      {log.student_name ? (
                        <div className="leading-tight">
                          <span className="font-bold text-slate-800">{log.student_name}</span>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            GR #{log.student_gr} {log.class_name ? `• ${log.class_name}` : ""}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">System Scope</span>
                      )}
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-3 text-right font-mono font-bold whitespace-nowrap">
                      {log.amount && log.amount > 0 ? (
                        <span className="text-emerald-700">{formatPkr(log.amount)}</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* Operator */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="leading-tight">
                        <span className="font-semibold text-slate-800 text-[11px]">{log.operator_name || "System"}</span>
                        <span className="text-[9px] text-slate-400 block font-mono">
                          {log.operator_id || "SYS"}
                        </span>
                      </div>
                    </td>

                    {/* Inspect Button */}
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLog(log);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-white active:scale-90 transition-all cursor-pointer shadow-2xs group-hover:border-slate-300"
                        title="Inspect full audit record"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card / Row View (visible only on mobile, sm:hidden) */}
          <div className="sm:hidden divide-y divide-slate-100">
            {logs.map((log) => (
              <div
                key={log._id}
                onClick={() => setSelectedLog(log)}
                className="p-3.5 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded-md border text-[9px] font-bold ${getCategoryBadgeClass(String(log.action_category))}`}>
                    {String(log.action_category).replace("_", " ")}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {formatTimestamp(log)}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900 leading-tight">
                      {log.action.replace(/_/g, " ")}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      Ref: <span className="font-bold text-slate-700">{log.entity_id}</span>
                    </p>
                  </div>
                  {log.amount && log.amount > 0 ? (
                    <div className="text-right">
                      <span className="text-xs font-black text-emerald-700 font-mono">
                        {formatPkr(log.amount)}
                      </span>
                    </div>
                  ) : null}
                </div>

                {log.student_name && (
                  <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-xl flex items-center justify-between">
                    <span>{log.student_name}</span>
                    <span className="font-mono text-[10px] text-slate-400">GR #{log.student_gr}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                  <span>Operator: <strong className="text-slate-600">{log.operator_name}</strong></span>
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    Tap to inspect
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls (Max 10 on PC, 5 on Mobile) */}
          <PaginationControls
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsLabel="audited logs"
            onPageChange={onPageChange}
          />
        </>
      )}

      {/* Drawer / Modal Inspector for Detailed Audit Event */}
      <MobileTableDrawer
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog ? selectedLog.action.replace(/_/g, " ") : "Audit Event"}
        subtitle={selectedLog ? `Ref: ${selectedLog.entity_id} • ${formatTimestamp(selectedLog)}` : undefined}
        badge={
          selectedLog ? (
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getSeverityBadgeClass(String(selectedLog.severity))}`}>
              {selectedLog.severity}
            </span>
          ) : undefined
        }
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            {/* Description Card */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Event Description
              </span>
              <p className="text-slate-800 text-xs sm:text-sm font-medium leading-relaxed">
                {selectedLog.description}
              </p>
            </div>

            {/* Core Event Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Category</span>
                <span className="font-bold text-slate-800 capitalize">
                  {String(selectedLog.action_category).replace("_", " ")}
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Entity Type</span>
                <span className="font-bold text-slate-800">{selectedLog.entity_type}</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Staff Operator</span>
                <span className="font-bold text-slate-800">{selectedLog.operator_name}</span>
                <span className="text-[10px] text-slate-400 block font-mono">ID: {selectedLog.operator_id}</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Financial Amount</span>
                <span className="font-bold text-emerald-700">
                  {formatPkr(selectedLog.amount)}
                </span>
              </div>
            </div>

            {/* Student Information if available */}
            {selectedLog.student_gr && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Associated Student Record
                </span>
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900">{selectedLog.student_name}</span>
                    {selectedLog.class_name && (
                      <span className="text-slate-500 text-[11px] block">Class: {selectedLog.class_name}</span>
                    )}
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-mono font-bold text-slate-700 text-xs">
                    GR #{selectedLog.student_gr}
                  </span>
                </div>
              </div>
            )}

            {/* Extended Details / Metadata Payload */}
            {selectedLog.details && Object.keys(selectedLog.details).length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Immutable Event Payload
                </span>
                <pre className="bg-slate-900 text-slate-100 p-3 rounded-2xl text-[11px] font-mono overflow-x-auto max-h-48 whitespace-pre-wrap">
                  {JSON.stringify(selectedLog.details, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </MobileTableDrawer>
    </div>
  );
};
