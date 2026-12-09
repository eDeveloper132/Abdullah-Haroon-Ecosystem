"use client";

import React, { useState } from "react";
import type { FeePayload } from "../../types/fee";
import { uploadFeeApi } from "../../services/api/feeApi";
import { SCHOOL_CLASSES } from "../../utils/classes";

interface ManualFeeFormProps {
  onSuccess?: () => void;
}

export const ManualFeeForm: React.FC<ManualFeeFormProps> = ({ onSuccess }) => {
  const [formData, setFormData] = useState<FeePayload>({
    class_name: "Class 1",
    monthly_tuition_fee: 1500,
    admission_fee: 5000,
    due_day_of_month: 10,
    late_fee_amount: 200,
    student_type: "regular",
    fee_exempt: false,
    status: "active",
  });

  const [loading, setLoading] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ type: "success" | "error" | "skipped"; text: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === "number") {
      setFormData((prev) => ({ ...prev, [name]: parseFloat(value) || 0 }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.class_name.trim()) {
      setResultMsg({ type: "error", text: "Please enter a valid class name." });
      return;
    }

    setLoading(true);
    setResultMsg(null);

    const res = await uploadFeeApi(formData);
    setLoading(false);

    if (res.success) {
      if (res.action === "skipped" || res.skipped) {
        setResultMsg({
          type: "skipped",
          text: res.message || `Fee structure for "${formData.class_name}" already exists and was skipped.`,
        });
      } else {
        setResultMsg({
          type: "success",
          text: res.message || `Fee structure for "${formData.class_name}" successfully saved!`,
        });
        if (onSuccess) onSuccess();
      }
    } else {
      setResultMsg({
        type: "error",
        text: res.message || "Failed to save fee structure.",
      });
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
      <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-slate-900">Configure Single Class Fee</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Manually set official tuition, admission, due date and late fine for a specific class.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
          Single Class Mode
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
              Class Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="class_name"
              list="school-classes-list"
              placeholder="e.g. Montessori, Nursery, KG-1, KG-2, Class 1"
              value={formData.class_name}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              required
            />
            <datalist id="school-classes-list">
              {SCHOOL_CLASSES.map((cls) => (
                <option key={cls} value={cls} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Monthly Tuition Fee (PKR) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              name="monthly_tuition_fee"
              min="0"
              placeholder="1500"
              value={formData.monthly_tuition_fee}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Admission Fee (PKR)
            </label>
            <input
              type="number"
              name="admission_fee"
              min="0"
              placeholder="5000"
              value={formData.admission_fee}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Due Day of Month (e.g. 10th)
            </label>
            <input
              type="number"
              name="due_day_of_month"
              min="1"
              max="28"
              value={formData.due_day_of_month}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Late Fee Surcharge (PKR)
            </label>
            <input
              type="number"
              name="late_fee_amount"
              min="0"
              value={formData.late_fee_amount}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Default Student Category</label>
            <select
              name="student_type"
              value={formData.student_type}
              onChange={handleChange}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              <option value="regular">Regular</option>
              <option value="special">Special</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end pt-2">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Saving Fee Structure...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
                Save Class Fee Structure
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
