"use client";

import React, { useState } from "react";
import type { ParsedFeeRow } from "../../types/fee";
import * as XLSX from "xlsx";
import { parseFeeWorksheet } from "../../utils/excelParser";

interface FeePasteImportProps {
  onParsedRows: (rows: ParsedFeeRow[], sourceName: string) => void;
}

export const FeePasteImport: React.FC<FeePasteImportProps> = ({ onParsedRows }) => {
  const [pastedText, setPastedText] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleParse = () => {
    if (!pastedText.trim()) {
      setErrorMsg("Please paste some tabular fee data first.");
      return;
    }

    try {
      setErrorMsg("");
      const workbook = XLSX.read(pastedText, { type: "string" });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet || !workbook.Sheets[firstSheet]) {
        setErrorMsg("Unable to parse pasted content. Please ensure valid rows.");
        return;
      }

      const rows = parseFeeWorksheet(workbook.Sheets[firstSheet]);
      if (rows.length === 0) {
        setErrorMsg("No fee structure rows found. Check column headers.");
        return;
      }

      onParsedRows(rows, "Pasted_Fee_Data.tsv");
      setPastedText("");
    } catch (err: any) {
      setErrorMsg("Failed to parse data: " + err.message);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
      <div>
        <h3 className="text-base font-bold text-slate-900">Paste Fee Data from Spreadsheet</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Copy rows directly from your spreadsheet and paste below for instant fee rate parsing.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
          {errorMsg}
        </div>
      )}

      <div>
        <textarea
          rows={6}
          value={pastedText}
          onChange={(e) => setPastedText(e.target.value)}
          placeholder={`class_name\tmonthly_tuition_fee\tadmission_fee\tdue_day_of_month\tlate_fee_amount\nClass 1\t1800\t6000\t10\t250\nClass 2\t1900\t6000\t10\t250`}
          className="w-full text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500">
          Tip: Include headers: <span className="font-mono font-semibold">class_name, monthly_tuition_fee, admission_fee</span>
        </span>
        <button
          onClick={handleParse}
          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          Parse & Preview Fee Rows
        </button>
      </div>
    </div>
  );
};
