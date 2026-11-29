"use client";

import React, { useState } from "react";
import type { StudentPayload } from "../../types/student";
import { uploadStudentApi } from "../../services/api/studentApi";

interface ManualStudentFormProps {
  onSuccess?: () => void;
}

export const ManualStudentForm: React.FC<ManualStudentFormProps> = ({ onSuccess }) => {
  const [formData, setFormData] = useState<StudentPayload>({
    gr_number: "",
    student_name: "",
    father_name: "",
    class_name: "Class 1",
    section: "",
    student_type: "Regular",
    monthly_fee: 1400,
    fee_exempt: false,
    status: "Active",
    admission_date: new Date().toISOString().split("T")[0],
  });

  const [loading, setLoading] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ type: "success" | "error" | "skipped"; text: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => {
        const updated = { ...prev, [name]: name === "monthly_fee" ? Number(value) || 0 : value };
        // Orphanage rule: fee_exempt must be true if Orphanage, monthly_fee must be 0
        if (name === "student_type") {
          if (value === "Orphanage") {
            updated.fee_exempt = true;
            updated.monthly_fee = 0;
          }
        }
        return updated;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.gr_number.trim() || !formData.student_name.trim() || !formData.father_name.trim() || !formData.class_name.trim()) {
      setResultMsg({ type: "error", text: "Please fill in all required fields (GR #, Student Name, Father Name, Class)." });
      return;
    }

    setLoading(true);
    setResultMsg(null);

    const isOrphanage = formData.student_type === "Orphanage";
    const payload = {
      ...formData,
      monthly_fee: isOrphanage ? 0 : Number(formData.monthly_fee) || 0,
      fee_exempt: isOrphanage ? true : Boolean(formData.fee_exempt),
      status: formData.status || "Active",
    };

    const res = await uploadStudentApi(payload);
    setLoading(false);

    if (res.success) {
      if (res.action === "skipped" || res.skipped) {
        setResultMsg({
          type: "skipped",
          text: res.message || `Student with GR #${formData.gr_number} already exists and was skipped.`,
        });
      } else {
        setResultMsg({
          type: "success",
          text: res.message || `Student ${formData.student_name} (GR #${formData.gr_number}) successfully admitted!`,
        });
        // Reset form for next entry
        setFormData({
          gr_number: "",
          student_name: "",
          father_name: "",
          class_name: formData.class_name,
          section: "",
          student_type: "Regular",
          monthly_fee: 1400,
          fee_exempt: false,
          status: "Active",
          admission_date: new Date().toISOString().split("T")[0],
        });
        if (onSuccess) onSuccess();
      }
    } else {
      setResultMsg({
        type: "error",
        text: res.message || "Failed to admit student. Please try again.",
      });
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
      <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-slate-900">Direct Student Admission Form</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Manually enter and register an individual student directly into the MongoDB database.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          Single Entry Mode
        </span>
      </div>

      {resultMsg && (
        <div
          className={`p-3.5 mb-5 rounded-xl text-xs font-medium flex items-center justify-between ${
            resultMsg.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : resultMsg.type === "skipped"
              ? "bg-amber-50 border border-amber-200 text-amber-800"
              : "bg-rose-50 border border-rose-200 text-rose-800"
          }`}
        >
          <span>
            {resultMsg.type === "success" && "✓ "}
            {resultMsg.type === "skipped" && "↷ "}
            {resultMsg.type === "error" && "✗ "}
            {resultMsg.text}
          </span>
          <button
            onClick={() => setResultMsg(null)}
            className="text-slate-500 hover:text-slate-800 font-bold ml-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              GR Number <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="gr_number"
              placeholder="e.g. 1045"
              value={formData.gr_number}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Student Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="student_name"
              placeholder="e.g. Hamza Tariq"
              value={formData.student_name}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Father Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="father_name"
              placeholder="e.g. Tariq Mahmood"
              value={formData.father_name}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Class <span className="text-rose-500">*</span>
            </label>
            <select
              name="class_name"
              value={formData.class_name}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="Nursery">Nursery</option>
              <option value="Prep">Prep</option>
              <option value="Class 1">Class 1</option>
              <option value="Class 2">Class 2</option>
              <option value="Class 3">Class 3</option>
              <option value="Class 4">Class 4</option>
              <option value="Class 5">Class 5</option>
              <option value="Class 6">Class 6</option>
              <option value="Class 7">Class 7</option>
              <option value="Class 8">Class 8</option>
              <option value="Class 9">Class 9</option>
              <option value="Class 10">Class 10</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Agreed Monthly Fee (PKR) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              name="monthly_fee"
              min="0"
              step="50"
              disabled={formData.student_type === "Orphanage"}
              placeholder="e.g. 1400"
              value={formData.student_type === "Orphanage" ? 0 : formData.monthly_fee}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:opacity-50"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category / Type</label>
            <select
              name="student_type"
              value={formData.student_type}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="Regular">Regular Student</option>
              <option value="Orphanage">Orphanage Student (100% Exempt - Fee 0)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Date</label>
            <input
              type="date"
              name="admission_date"
              value={
                typeof formData.admission_date === "string"
                  ? formData.admission_date
                  : formData.admission_date instanceof Date
                  ? formData.admission_date.toISOString().split("T")[0]
                  : ""
              }
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-6">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="fee_exempt"
                checked={formData.student_type === "Orphanage" ? true : Boolean(formData.fee_exempt)}
                disabled={formData.student_type === "Orphanage"}
                onChange={handleChange}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-xs font-medium text-slate-700">
                Fee Exempted {formData.student_type === "Orphanage" && "(Forced for Orphanage)"}
              </span>
            </label>

            <label className="inline-flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600">Lifecycle Status:</span>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-semibold text-slate-800"
              >
                <option value="Active">Active Student</option>
                <option value="Left">Left / Archived</option>
              </select>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Saving Student...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                Register Student
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
