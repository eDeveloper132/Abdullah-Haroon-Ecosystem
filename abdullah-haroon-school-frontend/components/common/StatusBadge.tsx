import React from "react";

interface StatusBadgeProps {
  status: "idle" | "uploading" | "success" | "skipped" | "error";
  theme?: "emerald" | "indigo";
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, theme = "emerald" }) => {
  if (status === "idle") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600">
        Pending
      </span>
    );
  }

  if (status === "uploading") {
    const isIndigo = theme === "indigo";
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
          isIndigo ? "bg-indigo-100 text-indigo-800" : "bg-emerald-100 text-emerald-800"
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full animate-spin ${
            isIndigo ? "bg-indigo-600" : "bg-emerald-600"
          }`}
        />
        Sending
      </span>
    );
  }

  if (status === "success") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        ✓ Saved
      </span>
    );
  }

  if (status === "skipped") {
    return (
      <span
        className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200"
        title="Duplicate record skipped"
      >
        ↷ Skipped
      </span>
    );
  }

  if (status === "error") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        ✗ Error
      </span>
    );
  }

  return null;
};
