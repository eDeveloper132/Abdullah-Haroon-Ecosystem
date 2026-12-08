import React from "react";
import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-6 shadow-sm text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center font-black text-lg">
          404
        </div>
        <h2 className="text-lg font-bold text-slate-900">Page Not Found</h2>
        <p className="text-xs text-slate-600">
          The requested school portal page does not exist or has been moved.
        </p>
        <Link
          href="/"
          className="inline-block px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
