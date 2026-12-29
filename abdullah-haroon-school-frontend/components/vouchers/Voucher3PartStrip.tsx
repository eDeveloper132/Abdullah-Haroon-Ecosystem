"use client";

import React from "react";
import type { FeeVoucherRecord } from "../../types/voucher";
import { formatCurrency } from "../../utils/formatters";

interface Voucher3PartStripProps {
  voucher: FeeVoucherRecord;
}

function formatShortMonth(ym: string): string {
  const parts = String(ym || "").split("-");
  if (parts.length !== 2) return ym;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11) return ym;
  return new Date(Date.UTC(year, monthIdx, 1)).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

const VoucherSingleCopy: React.FC<{
  copyTitle: "BANK COPY" | "SCHOOL COPY" | "STUDENT COPY";
  voucher: FeeVoucherRecord;
}> = ({ copyTitle, voucher }) => {
  const isOrphanage =
    voucher.student_type?.toLowerCase() === "orphanage" || voucher.payment_status === "Exempt";
  const includedMonths =
    Array.isArray(voucher.included_months) && voucher.included_months.length > 0
      ? voucher.included_months
      : [voucher.billing_month];
  const isMonthOnly = voucher.voucher_mode === "month_only";
  const isMultiMonthGross = !isMonthOnly && includedMonths.length > 1;
  const breakdown = Array.isArray(voucher.arrears_breakdown)
    ? voucher.arrears_breakdown
    : [];

  const issueDateFormatted = voucher.issue_date
    ? new Date(voucher.issue_date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

  const dueDateFormatted = voucher.due_date
    ? new Date(voucher.due_date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

  return (
    <div className="flex-1 bg-white border border-slate-300 rounded-lg p-3 sm:p-4 text-slate-900 flex flex-col justify-between text-[11px] shadow-2xs print:shadow-none print:border-black print:text-[10px]">
      {/* Header */}
      <div>
        <div className="text-center pb-2 border-b border-slate-200 print:border-black">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <div className="px-1 h-5 rounded-md bg-emerald-700 text-white font-bold flex items-center justify-center text-[8px] tracking-tight print:bg-black">
              LNH
            </div>
            <h3 className="font-extrabold tracking-tight text-xs print:text-[11px] uppercase">
              Lady Nusrat Haroon School
            </h3>
          </div>
          <div className="inline-block px-2 py-0.5 rounded bg-slate-100 font-bold text-[9px] tracking-wider text-slate-700 print:bg-slate-200 print:text-black">
            {copyTitle}
          </div>
        </div>

        {/* Voucher Meta details */}
        <div className="grid grid-cols-2 gap-1 py-2 text-[10px] border-b border-slate-100 print:border-slate-300">
          <div>
            <span className="text-slate-500 print:text-black">Voucher No:</span>{" "}
            <span className="font-mono font-bold text-slate-900 print:text-black">
              {voucher.voucher_no}
            </span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 print:text-black">Month:</span>{" "}
            <span className="font-bold text-slate-800 print:text-black">
              {formatShortMonth(voucher.billing_month)}
            </span>
          </div>
          {isMultiMonthGross ? (
            <div className="col-span-2 text-[9.5px] bg-purple-50 text-purple-900 border border-purple-200 rounded px-1.5 py-0.5 print:bg-white print:border-black print:text-black">
              <span className="font-bold uppercase">Gross ({includedMonths.length} Months):</span>{" "}
              {includedMonths.map(formatShortMonth).join(", ")}
            </div>
          ) : isMonthOnly ? (
            <div className="col-span-2 text-[9.5px] bg-blue-50 text-blue-900 border border-blue-200 rounded px-1.5 py-0.5 print:bg-white print:border-black print:text-black">
              <span className="font-bold uppercase">Specified Month Only:</span>{" "}
              {formatShortMonth(voucher.billing_month)}
            </div>
          ) : null}
          <div>
            <span className="text-slate-500 print:text-black">Issue Date:</span>{" "}
            <span className="font-medium text-slate-700 print:text-black">{issueDateFormatted}</span>
          </div>
          <div className="text-right">
            <span className="text-rose-600 font-bold print:text-black">Due Date:</span>{" "}
            <span className="font-bold text-rose-700 print:text-black">{dueDateFormatted}</span>
          </div>
        </div>

        {/* Student Identification */}
        <div className="py-2 space-y-1 border-b border-slate-100 print:border-slate-300 text-[10.5px]">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 print:text-black">GR Number:</span>
            <span className="font-mono font-bold text-slate-900 print:text-black">
              {voucher.gr_number}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 print:text-black">Student Name:</span>
            <span className="font-bold text-slate-900 print:text-black truncate max-w-[150px]">
              {voucher.student_name}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 print:text-black">Father Name:</span>
            <span className="font-medium text-slate-800 print:text-black truncate max-w-[150px]">
              {voucher.father_name}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 print:text-black">Class:</span>
            <span className="font-bold text-emerald-800 print:text-black">
              {voucher.class_name}
            </span>
          </div>
          <div className="flex justify-between items-center pt-0.5">
            <span className="text-slate-500 print:text-black">Category:</span>
            <span
              className={`font-bold px-1.5 py-0.2 rounded text-[9px] uppercase ${
                isOrphanage
                  ? "bg-purple-100 text-purple-800 border border-purple-200 print:border-black"
                  : "bg-slate-100 text-slate-800 print:bg-white"
              }`}
            >
              {isOrphanage ? "Orphanage" : "Regular"}
            </span>
          </div>
        </div>

        {/* Itemized Financial Breakdown (No late fees, zero penalty) */}
        <div className="py-2 space-y-1 text-[10.5px]">
          <div className="flex justify-between">
            <span className="text-slate-600 print:text-black">
              Monthly Tuition ({formatShortMonth(voucher.billing_month)}):
            </span>
            <span className="font-mono font-semibold">
              {isOrphanage ? "Rs. 0 (Exempt)" : formatCurrency(voucher.monthly_fee ?? voucher.base_fee)}
            </span>
          </div>
          {!isOrphanage && breakdown.length > 0 && (
            <div className="pl-2 border-l-2 border-slate-200 print:border-black space-y-0.5 text-[9.5px] text-slate-600 print:text-black">
              {breakdown.map((item) => (
                <div key={`${item.billing_month}-${item.voucher_no || "unbilled"}`} className="flex justify-between">
                  <span>Pending {formatShortMonth(item.billing_month)}:</span>
                  <span className="font-mono">{formatCurrency(item.amount)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-600 print:text-black">Previous Outstanding Arrears:</span>
            <span className="font-mono font-semibold text-rose-600 print:text-black">
              {isOrphanage ? "Rs. 0" : formatCurrency(voucher.previous_arrears ?? voucher.arrears_amount ?? 0)}
            </span>
          </div>

          <div className="flex justify-between pt-1 border-t border-slate-200 print:border-black font-bold">
            <span className="text-slate-900 print:text-black">
              {isMultiMonthGross ? "Gross Total Payable:" : "Total Net Payable:"}
            </span>
            <span className="font-mono text-emerald-700 print:text-black font-bold text-xs">
              {isOrphanage ? "Rs. 0" : formatCurrency(voucher.total_payable ?? voucher.total_payable_before_due)}
            </span>
          </div>

          {(voucher.amount_paid !== undefined && voucher.amount_paid > 0) && (
            <div className="flex justify-between text-slate-700 print:text-black pt-0.5 font-semibold text-[10px]">
              <span>Amount Paid:</span>
              <span className="font-mono text-emerald-700 print:text-black">
                {formatCurrency(voucher.amount_paid)}
              </span>
            </div>
          )}

          {(voucher.balance_remaining !== undefined && voucher.balance_remaining > 0) && (
            <div className="flex justify-between text-rose-700 print:text-black pt-0.5 font-bold text-[10px]">
              <span>Balance Remaining:</span>
              <span className="font-mono">
                {formatCurrency(voucher.balance_remaining)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer & Audit Verification */}
      <div className="pt-2 border-t border-slate-200 print:border-black space-y-2 mt-2">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-semibold text-slate-500 print:text-black">Status:</span>
          <span
            className={`font-bold px-2 py-0.5 rounded text-[9px] uppercase ${
              voucher.payment_status === "Paid"
                ? "bg-emerald-100 text-emerald-800"
                : voucher.payment_status === "Partial"
                ? "bg-amber-100 text-amber-800"
                : voucher.payment_status === "Exempt"
                ? "bg-purple-100 text-purple-800"
                : "bg-rose-100 text-rose-800"
            }`}
          >
            {voucher.payment_status}
          </span>
        </div>

        {voucher.receipt_no && (
          <div className="text-[9px] font-mono text-slate-500 print:text-black">
            Receipt: <span className="font-bold text-slate-900">{voucher.receipt_no}</span>
          </div>
        )}

        {/* Collection details signature box */}
        <div className="pt-4 flex justify-between items-end text-[9px] text-slate-400 print:text-black">
          <div>
            <div>Paid Date: ____________</div>
            <div>Bank / Cashier Stamp</div>
          </div>
          <div className="text-right">
            <div>___________________</div>
            <div>Authorized Signature</div>
          </div>
        </div>

        {/* Policy Statement Note */}
        <p className="text-[8px] text-slate-400 print:text-slate-600 leading-tight italic pt-1 border-t border-slate-100 print:border-slate-300">
          &quot;Fees must be deposited on or before the due date. Unpaid balances will carry forward as arrears. Fees once paid are non-refundable.&quot;
        </p>
      </div>
    </div>
  );
};

export const Voucher3PartStrip: React.FC<Voucher3PartStripProps> = ({ voucher }) => {
  return (
    <div className="bg-white border-2 border-slate-300 rounded-2xl p-4 shadow-sm print:shadow-none print:border-0 print:p-0 print:mb-8 print:break-inside-avoid">
      {/* 3-Part Strip Grid: Bank Copy | School Copy | Student Copy */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 print:grid-cols-3 print:gap-2">
        <VoucherSingleCopy copyTitle="BANK COPY" voucher={voucher} />
        <VoucherSingleCopy copyTitle="SCHOOL COPY" voucher={voucher} />
        <VoucherSingleCopy copyTitle="STUDENT COPY" voucher={voucher} />
      </div>
    </div>
  );
};
