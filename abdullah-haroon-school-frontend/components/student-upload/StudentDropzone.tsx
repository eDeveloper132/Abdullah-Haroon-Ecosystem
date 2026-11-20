"use client";

import React, { useRef, type ChangeEvent, type DragEvent } from "react";
import { downloadStudentTemplate } from "../../utils/excelParser";

interface StudentDropzoneProps {
  fileName: string;
  fileSize: string;
  totalRows: number;
  sheetNames: string[];
  selectedSheet: string;
  isDragging: boolean;
  onFileSelected: (file: File) => void;
  onSheetChanged: (sheetName: string) => void;
  setIsDragging: (val: boolean) => void;
}

export const StudentDropzone: React.FC<StudentDropzoneProps> = ({
  fileName,
  fileSize,
  totalRows,
  sheetNames,
  selectedSheet,
  isDragging,
  onFileSelected,
  onSheetChanged,
  setIsDragging,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      onFileSelected(files[0]);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      onFileSelected(files[0]);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">Upload Student Admissions Sheet</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Expected columns: <span className="font-mono text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded">gr_number, student_name, father_name, class_name, section, student_type, fee_exempt, status, admission_date</span>
          </p>
        </div>

        <button
          onClick={downloadStudentTemplate}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold transition-all self-start sm:self-auto cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download Sample Excel Template
        </button>
      </div>

      {/* Drag & Drop Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
          isDragging
            ? "border-emerald-500 bg-emerald-50/50 scale-[0.99]"
            : "border-slate-300 hover:border-emerald-400 bg-slate-50/50 hover:bg-emerald-50/20"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx, .xls, .csv"
          onChange={handleFileInputChange}
          className="hidden"
        />

        <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-3">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>

        <p className="text-sm font-semibold text-slate-800">
          {fileName ? (
            <span className="text-emerald-700 font-bold">{fileName}</span>
          ) : (
            "Choose an Excel file or drag & drop here"
          )}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Supports Microsoft Excel (.xlsx, .xls) and CSV (.csv) format
        </p>

        {fileName && (
          <span className="inline-block mt-3 text-xs font-medium text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
            {fileSize} • {totalRows} students detected
          </span>
        )}
      </div>

      {/* Multiple sheet selector */}
      {sheetNames.length > 1 && (
        <div className="mt-4 flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-600">Select Sheet:</span>
          <select
            value={selectedSheet}
            onChange={(e) => onSheetChanged(e.target.value)}
            className="text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {sheetNames.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};
