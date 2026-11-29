"use client";

import React, { useState, useEffect } from "react";
import type { FeePayload } from "../../types/fee";
import { updateFeeStructureApi } from "../../services/api/feeApi";

interface EditFeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  feeStructure: (FeePayload & { _id?: string }) | null;
  onSuccess: () => void;
}

export const EditFeeModal: React.FC<EditFeeModalProps> = ({
  isOpen,
  onClose,
  feeStructure,
  onSuccess,
}) => {
  const [formData, setFormData] = useState<Partial<FeePayload>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (feeStructure) {
      setFormData({
        class_name: feeStructure.class_name,
        monthly_tuition_fee: feeStructure.monthly_tuition_fee,
        admission_fee: feeStructure.admission_fee,
        due_day_of_month: feeStructure.due_day_of_month ?? 10,
        late_fee_amount: feeStructure.late_fee_amount ?? 0,
      });
      setError("");
    }
  }, [feeStructure]);

  if (!isOpen || !feeStructure) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const targetId = feeStructure._id || feeStructure.class_name;
    const res = await updateFeeStructureApi(targetId, formData);
    setLoading(false);

    if (res.success) {
      onSuccess();
      onClose();
    } else {
      setError(res.message || "Failed to update fee structure.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto border border-slate-200">
        <div className="px-4 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Edit Fee Structure</h3>
            <p className="text-xs text-slate-400">Class: {feeStructure.class_name}</p>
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

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Class Name *</label>
            <input
              type="text"
              required
              value={formData.class_name || ""}
              onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Monthly Tuition (PKR) *</label>
              <input
                type="number"
                min="0"
                required
                value={formData.monthly_tuition_fee ?? ""}
                onChange={(e) =>
                  setFormData({ ...formData, monthly_tuition_fee: Number(e.target.value) })
                }
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Admission Fee (PKR) *</label>
              <input
                type="number"
                min="0"
                required
                value={formData.admission_fee ?? ""}
                onChange={(e) => setFormData({ ...formData, admission_fee: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Due Day of Month *</label>
              <input
                type="number"
                min="1"
                max="31"
                required
                value={formData.due_day_of_month ?? 10}
                onChange={(e) =>
                  setFormData({ ...formData, due_day_of_month: Number(e.target.value) })
                }
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Late Fee Penalty (PKR)</label>
              <input
                type="number"
                min="0"
                value={formData.late_fee_amount ?? 0}
                onChange={(e) =>
                  setFormData({ ...formData, late_fee_amount: Number(e.target.value) })
                }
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
