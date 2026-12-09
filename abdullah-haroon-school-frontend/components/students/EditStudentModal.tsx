"use client";

import React, { useState, useEffect } from "react";
import type { StudentPayload } from "../../types/student";
import { updateStudentApi } from "../../services/api/studentApi";
import { SCHOOL_CLASSES } from "../../utils/classes";

interface EditStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: (StudentPayload & { _id?: string }) | null;
  onSuccess: () => void;
}

export const EditStudentModal: React.FC<EditStudentModalProps> = ({
  isOpen,
  onClose,
  student,
  onSuccess,
}) => {
  const [formData, setFormData] = useState<Partial<StudentPayload>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (student) {
      setFormData({
        gr_number: student.gr_number,
        student_name: student.student_name,
        father_name: student.father_name,
        class_name: student.class_name,
        section: student.section || "",
        student_type: student.student_type || "Regular",
        monthly_fee: student.monthly_fee ?? 0,
        fee_exempt: student.fee_exempt ?? false,
        status: student.status ? (String(student.status).toLowerCase() === "left" ? "Left" : "Active") : "Active",
        admission_date: student.admission_date,
      });
      setError("");
    }
  }, [student]);

  if (!isOpen || !student) return null;

  const handleTypeChange = (type: string) => {
    const isOrphanage = type === "Orphanage";
    setFormData((prev) => ({
      ...prev,
      student_type: type,
      fee_exempt: isOrphanage,
      monthly_fee: isOrphanage ? 0 : prev.monthly_fee,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const targetId = student._id || student.gr_number;
    const res = await updateStudentApi(targetId, formData);
    setLoading(false);

    if (res.success) {
      onSuccess();
      onClose();
    } else {
      setError(res.message || "Failed to update student record.");
    }
  };

  const dateValue =
    typeof formData.admission_date === "string"
      ? formData.admission_date.split("T")[0]
      : formData.admission_date instanceof Date
      ? formData.admission_date.toISOString().split("T")[0]
      : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-200">
        <div className="px-4 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Edit Student Record</h3>
            <p className="text-xs text-slate-400">GR #{student.gr_number} • {student.student_name}</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg p-1 transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Student Name *</label>
              <input
                type="text"
                required
                value={formData.student_name || ""}
                onChange={(e) => setFormData({ ...formData, student_name: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Father Name *</label>
              <input
                type="text"
                required
                value={formData.father_name || ""}
                onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Class / Grade *</label>
              <select
                required
                value={formData.class_name || ""}
                onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                {formData.class_name &&
                  !(SCHOOL_CLASSES as readonly string[]).includes(formData.class_name) && (
                    <option value={formData.class_name}>{formData.class_name} (Current)</option>
                  )}
                {SCHOOL_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category (Student Type) *</label>
              <select
                value={formData.student_type || "Regular"}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              >
                <option value="Regular">Regular Student</option>
                <option value="Orphanage">Orphanage (Ashiana - 100% Free)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Agreed Monthly Fee (PKR) *
              </label>
              <input
                type="number"
                min="0"
                required
                disabled={formData.student_type === "Orphanage"}
                value={formData.student_type === "Orphanage" ? 0 : formData.monthly_fee ?? ""}
                onChange={(e) => setFormData({ ...formData, monthly_fee: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 font-mono"
              />
              {formData.student_type === "Orphanage" && (
                <span className="text-[10px] text-emerald-600 font-medium">Orphanage students are permanently PKR 0</span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Lifecycle Status *</label>
              <select
                value={formData.status || "Active"}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as "Active" | "Left" })}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              >
                <option value="Active">Active Student</option>
                <option value="Left">Left / Inactive (Archive)</option>
              </select>
            </div>

            <div className="col-span-1 sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Admission Date</label>
              <input
                type="date"
                value={dateValue}
                onChange={(e) => setFormData({ ...formData, admission_date: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
