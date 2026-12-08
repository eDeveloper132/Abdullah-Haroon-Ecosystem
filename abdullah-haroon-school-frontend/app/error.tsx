"use client";

import React from "react";

export default function GlobalAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white border border-rose-200 rounded-3xl p-6 shadow-sm text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-black text-xl">
          !
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Something went wrong
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          {error?.message || "An unexpected error occurred while rendering this page."}
        </p>
        <button
          onClick={reset}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
