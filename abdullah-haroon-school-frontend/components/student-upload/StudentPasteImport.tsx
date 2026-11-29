"use client";

import React, { useState } from "react";
import type { ParsedStudentRow } from "../../types/student";
import * as XLSX from "xlsx";
import { parseStudentWorksheet } from "../../utils/excelParser";

interface StudentPasteImportProps {
  onParsedRows: (rows: ParsedStudentRow[], sourceName: string) => void;
}

export const StudentPasteImport: React.FC<StudentPasteImportProps> = ({ onParsedRows }) => {
  const [pastedText, setPastedText] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleParse = () => {
    if (!pastedText.trim()) {
      setErrorMsg("Please paste some tabular data first.");
      return;
    }

    try {
      setErrorMsg("");
      // Read pasted text (TSV or CSV) using XLSX
      const workbook = XLSX.read(pastedText, { type: "string" });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet || !workbook.Sheets[firstSheet]) {
        setErrorMsg("Unable to parse pasted content. Please ensure valid rows.");
        return;
      }

      const rows = parseStudentWorksheet(workbook.Sheets[firstSheet]);
      if (rows.length === 0) {
        setErrorMsg("No student rows found in the pasted data. Check column headers.");
        return;
      }

      onParsedRows(rows, "Pasted_Data.tsv");
      setPastedText("");
    } catch (err: any) {
      setErrorMsg("Failed to parse data: " + err.message);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
      <div>
        <h3 className="text-base font-bold text-slate-900">Paste Data from Excel / Google Sheets</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Copy rows directly from your spreadsheet (including header row) and paste below for instant import.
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
          placeholder={`gr_number\tstudent_name\tfather_name\tclass_name\tsection\tstudent_type\tfee_exempt\tstatus\tadmission_date\n1001\tAli Khan\tTariq Khan\tClass 1\tA\tRegular\tno\tactive\t2024-01-10`}
          className="w-full text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500">
          Tip: Include headers: <span className="font-mono font-semibold">gr_number, student_name, father_name, class_name</span>
        </span>
        <button
          onClick={handleParse}
          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          Parse & Preview Rows
        </button>
      </div>
    </div>
  );
};
