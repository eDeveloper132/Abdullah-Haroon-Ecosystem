"use client";

import React, { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { sanitizeRedirectPath } from "../../utils/auth";

function AuthForm() {
  const searchParams = useSearchParams();
  const fromTarget = sanitizeRedirectPath(searchParams.get("from"));
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const switchMode = (nextMode: "login" | "signup") => {
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (mode === "signup" && password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === "login"
        ? "/api/auth/login"
        : "/api/auth/signup";
      const body = mode === "login"
        ? { email: email.trim(), password }
        : { name: name.trim(), email: email.trim(), password, confirmPassword };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        setErrorMessage(data.message || "Authentication failed.");
        setLoading(false);
        return;
      }

      if (mode === "signup") {
        setSuccessMessage(
          data.message ||
            (data.pendingApproval
              ? "Account created and pending administrator approval."
              : "Account created. You can now sign in.")
        );
        setPassword("");
        setConfirmPassword("");
        setMode("login");
        setLoading(false);
        return;
      }

      setRedirecting(true);
      setSuccessMessage("Signed in successfully. Entering portal...");
      window.setTimeout(() => {
        window.location.href = fromTarget;
      }, 300);
    } catch (error) {
      console.error("Authentication request error:", error);
      setErrorMessage("Unable to connect to the authentication service.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="relative bg-white/95 border border-slate-200 rounded-3xl shadow-2xl p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 text-white font-black text-lg tracking-tight shadow-lg mb-3">
            LNH
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            Lady Nusrat Haroon School
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Management &amp; Billing Portal
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 mb-5 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`rounded-lg py-2 text-sm font-bold transition cursor-pointer ${mode === "login" ? "bg-white text-slate-900 shadow" : "text-slate-500"}`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode("signup")}
            className={`rounded-lg py-2 text-sm font-bold transition cursor-pointer ${mode === "signup" ? "bg-white text-slate-900 shadow" : "text-slate-500"}`}
          >
            Sign up
          </button>
        </div>

        {errorMessage && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            {errorMessage}
          </div>
        )}
        {successMessage && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label htmlFor="name" className="block text-xs font-bold text-slate-700 mb-1.5">
                Full name
              </label>
              <input
                id="name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                required
                autoComplete="name"
                className="w-full px-3.5 py-3 rounded-2xl border border-slate-300 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Your name"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-bold text-slate-700 mb-1.5">
              Email address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              required
              autoComplete="email"
              className="w-full px-3.5 py-3 rounded-2xl border border-slate-300 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="name@school.edu"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                required
                minLength={8}
                maxLength={128}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className="w-full px-3.5 pr-12 py-3 rounded-2xl border border-slate-300 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 px-3.5 text-xs font-bold text-slate-500 cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {mode === "signup" && (
            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-bold text-slate-700 mb-1.5">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                className="w-full px-3.5 py-3 rounded-2xl border border-slate-300 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Repeat your password"
              />
              <p className="text-[11px] text-slate-500 mt-1.5">
                New staff accounts require administrator activation before first sign in.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || redirecting}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-indigo-700 hover:from-emerald-700 hover:to-indigo-800 text-white font-bold text-xs uppercase tracking-wider shadow-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading || redirecting
              ? "Please wait..."
              : mode === "login"
              ? "Sign in"
              : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="text-slate-400 text-xs">Loading authentication...</div>}>
        <AuthForm />
      </Suspense>
    </div>
  );
}
