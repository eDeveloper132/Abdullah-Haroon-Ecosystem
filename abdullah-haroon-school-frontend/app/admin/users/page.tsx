"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "../../../components/common/PageHeader";
import { useAuth } from "../../../components/common/AuthProvider";
import { ROLE_META } from "../../../utils/rbac";
import { VALID_USER_ROLES, type UserRole } from "../../../utils/auth";

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  gr_number?: string | null;
  active: boolean;
  approved_at?: string | null;
  approved_by_name?: string | null;
  deactivated_at?: string | null;
  email_verified: boolean;
  last_login_at?: string | null;
  createdAt?: string;
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [filterTab, setFilterTab] = useState<
    "all" | "pending" | "active" | "deactivated" | "unverified"
  >("all");
  const [grDrafts, setGrDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/users", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && Array.isArray(data.users)) {
        setUsers(data.users);
        const drafts: Record<string, string> = {};
        for (const u of data.users as ManagedUser[]) {
          drafts[u.id] = u.gr_number || "";
        }
        setGrDrafts(drafts);
      } else {
        setFeedback({ type: "error", text: data.message || "Unable to load users." });
      }
    } catch {
      setFeedback({ type: "error", text: "Unable to connect to the server." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const activeVerifiedAdminCount = users.filter(
    (u) => u.role === "admin" && u.active && u.email_verified
  ).length;

  const isPreviouslyDeactivated = (u: ManagedUser) =>
    !u.active && (Boolean(u.approved_at) || Boolean(u.deactivated_at));

  const isPendingInitialApproval = (u: ManagedUser) =>
    u.email_verified && !u.active && !isPreviouslyDeactivated(u);

  const pendingApprovalUsers = users.filter(isPendingInitialApproval);
  const deactivatedUsers = users.filter(isPreviouslyDeactivated);
  const unverifiedUsers = users.filter((u) => !u.email_verified);
  const activeUsers = users.filter((u) => u.active && u.email_verified);

  const visibleUsers = users.filter((u) => {
    if (filterTab === "pending") return isPendingInitialApproval(u);
    if (filterTab === "active") return u.active && u.email_verified;
    if (filterTab === "deactivated") return isPreviouslyDeactivated(u);
    if (filterTab === "unverified") return !u.email_verified;
    return true;
  });

  const handleUpdateUser = async (
    targetId: string,
    payload: Partial<{
      active: boolean;
      role: UserRole;
      email_verified: boolean;
      gr_number: string | null;
    }>
  ) => {
    setSavingId(targetId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/auth/users/${encodeURIComponent(targetId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.user) {
        setUsers((prev) =>
          prev.map((u) => (u.id === targetId ? { ...u, ...data.user } : u))
        );
        setGrDrafts((prev) => ({
          ...prev,
          [targetId]: data.user.gr_number || "",
        }));
        const boundSuffix = data.boundStudent
          ? ` — linked to GR #${data.boundStudent.gr_number} (${data.boundStudent.student_name}, ${data.boundStudent.class_name})`
          : "";
        setFeedback({
          type: "success",
          text: `Updated ${data.user.email} successfully${boundSuffix}.`,
        });
      } else {
        setFeedback({ type: "error", text: data.message || "Update failed." });
      }
    } catch {
      setFeedback({ type: "error", text: "Network error while updating account." });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <PageHeader
        title="User Accounts & Role Management"
        subtitle="Approve pending signups, assign school roles (Admin, Cashier, Teacher, Student, Staff), and manage account activation."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Users & Roles" },
        ]}
        actions={
          <button
            onClick={loadUsers}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Refresh Accounts
          </button>
        }
      />

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-semibold border ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Role Permissions Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {(["admin", "cashier", "teacher", "student"] as UserRole[]).map((r) => (
          <div key={r} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-1.5">
            <span className={`inline-block px-2 py-0.5 rounded-lg border text-[10px] font-bold ${ROLE_META[r].badgeClass}`}>
              {ROLE_META[r].label}
            </span>
            <p className="text-[11px] text-slate-600 leading-relaxed">{ROLE_META[r].description}</p>
          </div>
        ))}
      </div>

      {/* Pending Approval Queue Alert Banner */}
      {pendingApprovalUsers.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="mt-1 w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
            <div className="text-xs text-amber-950">
              <p className="font-black">
                {pendingApprovalUsers.length} Verified Account Request{pendingApprovalUsers.length > 1 ? "s" : ""} Awaiting Admin Approval
              </p>
              <p className="text-amber-800 mt-0.5">
                These users have verified their email address and cannot sign in until you assign their role and approve their request.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFilterTab("pending")}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0"
          >
            Review Pending ({pendingApprovalUsers.length})
          </button>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "all", label: `All Accounts (${users.length})` },
          { key: "pending", label: `Pending Approval (${pendingApprovalUsers.length})` },
          { key: "active", label: `Approved & Active (${activeUsers.length})` },
          { key: "deactivated", label: `Deactivated (${deactivatedUsers.length})` },
          { key: "unverified", label: `Unverified Email (${unverifiedUsers.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterTab(tab.key as any)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              filterTab === tab.key
                ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 min-w-[820px]">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Student GR #</th>
                <th className="py-3 px-4 text-center">Email Verified</th>
                <th className="py-3 px-4 text-center">Account Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading school user accounts...
                  </td>
                </tr>
              ) : visibleUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No accounts match this filter.
                  </td>
                </tr>
              ) : (
                visibleUsers.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  const isLastActiveAdmin =
                    u.role === "admin" &&
                    u.active &&
                    u.email_verified &&
                    activeVerifiedAdminCount <= 1;
                  const lockAdminChange = isSelf || isLastActiveAdmin;
                  const busy = savingId === u.id;
                  const draftGr = grDrafts[u.id] ?? "";
                  const grDirty = draftGr.trim() !== (u.gr_number || "").trim();

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">
                          {u.name}{" "}
                          {isSelf && <span className="text-[10px] text-emerald-600">(You)</span>}
                          {isLastActiveAdmin && (
                            <span className="ml-1 text-[10px] text-slate-500 font-semibold">
                              (Primary Admin)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">{u.email}</div>
                      </td>

                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          disabled={lockAdminChange || busy}
                          title={
                            isLastActiveAdmin
                              ? "Cannot demote the last active verified administrator"
                              : undefined
                          }
                          onChange={(e) =>
                            handleUpdateUser(u.id, { role: e.target.value as UserRole })
                          }
                          className="text-xs font-semibold bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-slate-800 disabled:opacity-60"
                        >
                          {VALID_USER_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_META[r].label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-4">
                        {u.role === "student" ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={draftGr}
                              disabled={busy}
                              onChange={(e) =>
                                setGrDrafts((prev) => ({
                                  ...prev,
                                  [u.id]: e.target.value,
                                }))
                              }
                              placeholder="Bind GR #"
                              className="w-28 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                            <button
                              type="button"
                              disabled={busy || !grDirty}
                              onClick={() =>
                                handleUpdateUser(u.id, {
                                  gr_number: draftGr.trim() ? draftGr.trim() : null,
                                })
                              }
                              className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40 cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            u.email_verified
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {u.email_verified ? "Verified" : "Unverified"}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            u.active
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : isPreviouslyDeactivated(u)
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : u.email_verified
                              ? "bg-amber-50 text-amber-800 border-amber-300"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {u.active
                            ? "Approved & Active"
                            : isPreviouslyDeactivated(u)
                            ? "Deactivated"
                            : u.email_verified
                            ? "Pending Admin Approval"
                            : "Awaiting Email Verification"}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            disabled={
                              (u.active && lockAdminChange) ||
                              (!u.active && !u.email_verified) ||
                              busy
                            }
                            title={
                              u.active && isLastActiveAdmin
                                ? "Cannot deactivate the last active verified administrator"
                                : !u.active && !u.email_verified
                                ? "User must verify their email address before admin approval"
                                : undefined
                            }
                            onClick={() => handleUpdateUser(u.id, { active: !u.active })}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              u.active
                                ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
                                : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                            }`}
                          >
                            {busy
                              ? "..."
                              : u.active
                              ? "Deactivate"
                              : !u.email_verified
                              ? "Unverified"
                              : isPreviouslyDeactivated(u)
                              ? "Reactivate"
                              : "Approve Request"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
