"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { sanitizeRedirectPath } from "../../utils/auth";
import { canAccessPage, getRoleHomeRoute } from "../../utils/rbac";

type AuthMode = "login" | "signup" | "verify";

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function AuthForm() {
  const searchParams = useSearchParams();
  const fromTarget = sanitizeRedirectPath(searchParams.get("from"));
  const queryVerify = searchParams.get("verify") === "1";
  const queryEmail = searchParams.get("email") || "";

  const [mode, setMode] = useState<AuthMode>(queryVerify ? "verify" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(queryEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Shown ONLY on Sign-In page when an unverified user tries to log in (never shown to verified users)
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  // Shown when a user has verified their email, but is not yet approved by an administrator
  const [pendingApprovalBanner, setPendingApprovalBanner] = useState<string | null>(null);

  // Live 1-minute (60s) countdown for the active 6-digit OTP
  const [otpSecondsLeft, setOtpSecondsLeft] = useState<number>(queryVerify ? 60 : 0);

  useEffect(() => {
    if (otpSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setOtpSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpSecondsLeft]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
    setPendingApprovalBanner(null);
    if (nextMode !== "login") {
      setUnverifiedEmail(null);
    }
  };

  const handleSendVerificationLink = async (targetEmail: string) => {
    const cleanEmail = targetEmail.trim();
    if (!cleanEmail) {
      setErrorMessage("Enter your email address to receive a verification link.");
      return;
    }

    setResending(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        setErrorMessage(data.message || "Unable to send verification link.");
        setResending(false);
        return;
      }

      if (data.alreadyVerified) {
        setUnverifiedEmail(null);
        setMode("login");
        if (data.pendingApproval) {
          setPendingApprovalBanner(
            data.message ||
              "Your email is verified, and your account is awaiting administrator approval before you can sign in."
          );
          setSuccessMessage(null);
        } else {
          setPendingApprovalBanner(null);
          setSuccessMessage(data.message || "Your account is already verified. Please sign in.");
        }
        setResending(false);
        return;
      }

      setEmail(cleanEmail);
      setOtp("");
      setOtpSecondsLeft(Number(data.otpExpiresInSeconds) || 60);
      setUnverifiedEmail(null);
      setMode("verify");
      setSuccessMessage(
        data.message ||
          "A new verification link and 6-digit code have been sent to your email. The code expires in 1 minute."
      );
    } catch (error) {
      console.error("Resend verification request error:", error);
      setErrorMessage("Unable to connect to the authentication service.");
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (mode === "verify") {
      const cleanOtp = otp.replace(/\D/g, "");
      if (cleanOtp.length !== 6) {
        setErrorMessage("Please enter the 6-digit verification code sent to your email.");
        return;
      }

      setLoading(true);
      try {
        const response = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), otp: cleanOtp }),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
          setErrorMessage(data.message || "Verification failed.");
          if (data.code === "OTP_EXPIRED" || data.code === "OTP_ATTEMPTS_EXCEEDED") {
            setOtpSecondsLeft(0);
          }
          setLoading(false);
          return;
        }

        setOtp("");
        setOtpSecondsLeft(0);
        setUnverifiedEmail(null);
        setMode("login");
        if (data.pendingApproval || data.active === false) {
          setPendingApprovalBanner(
            data.message ||
              "Email verified successfully! Your account is not eligible to sign in yet — an administrator must approve your request first."
          );
          setSuccessMessage(null);
        } else {
          setPendingApprovalBanner(null);
          setSuccessMessage(
            data.message || "Email verified successfully! You can now sign in."
          );
        }
        setLoading(false);
      } catch (error) {
        console.error("Verify email request error:", error);
        setErrorMessage("Unable to connect to the authentication service.");
        setLoading(false);
      }
      return;
    }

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
        if (mode === "login" && data.code === "EMAIL_NOT_VERIFIED" && data.emailVerified === false) {
          setUnverifiedEmail(data.email || email.trim());
          setPendingApprovalBanner(null);
          setErrorMessage(data.message || "Email verification required.");
        } else if (mode === "login" && data.code === "ACCOUNT_PENDING_APPROVAL") {
          setUnverifiedEmail(null);
          setErrorMessage(null);
          setPendingApprovalBanner(
            data.message ||
              "Your email is verified, but your account is not eligible to sign in until an administrator approves your request."
          );
        } else {
          setUnverifiedEmail(null);
          setPendingApprovalBanner(null);
          setErrorMessage(data.message || "Authentication failed.");
        }
        setLoading(false);
        return;
      }

      if (mode === "signup") {
        setPassword("");
        setConfirmPassword("");
        setOtp("");
        setUnverifiedEmail(null);
        setOtpSecondsLeft(data.emailSent ? Number(data.otpExpiresInSeconds) || 60 : 0);
        setMode("verify");
        setSuccessMessage(
          data.message ||
            "Account created! Enter the 6-digit verification code sent to your email (expires in 1 minute)."
        );
        setLoading(false);
        return;
      }

      setUnverifiedEmail(null);
      setRedirecting(true);
      setSuccessMessage("Signed in successfully. Entering portal...");
      const role = data.user?.role;
      const requestedPath = fromTarget.split("?")[0] || "/";
      const destination =
        role && fromTarget && fromTarget !== "/" && canAccessPage(role, requestedPath)
          ? fromTarget
          : data.redirectTo || getRoleHomeRoute(role);
      window.setTimeout(() => {
        window.location.href = destination;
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
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-2.5">
            <p className="leading-relaxed">{errorMessage}</p>
            {/* Conditional Verify Your Account button: shown ONLY on Sign-In for unverified accounts */}
            {mode === "login" && unverifiedEmail && (
              <button
                type="button"
                disabled={resending}
                onClick={() => handleSendVerificationLink(unverifiedEmail)}
                className="w-full py-2.5 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                {resending ? "Sending Verification Link..." : "Verify Your Account"}
              </button>
            )}
          </div>
        )}

        {pendingApprovalBanner && (
          <div className="mb-4 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-2.5">
            <div className="flex items-center gap-2 font-black text-amber-900">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
              <span>Awaiting Administrator Approval</span>
            </div>
            <p className="leading-relaxed text-amber-900/90">{pendingApprovalBanner}</p>
            <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] font-bold">
              <div className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-center">
                ✓ 1. Created
              </div>
              <div className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-center">
                ✓ 2. Verified
              </div>
              <div className="px-2 py-1 rounded-lg bg-amber-200/80 text-amber-950 text-center">
                ⏳ 3. Approval
              </div>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs leading-relaxed">
            {successMessage}
          </div>
        )}

        {mode === "verify" ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-800">Email Verification</p>
                <p className="text-[11px] text-slate-500">
                  6-digit OTP expires in 1 minute
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full font-mono font-bold text-xs ${
                  otpSecondsLeft > 0
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-rose-100 text-rose-700"
                }`}
              >
                {otpSecondsLeft > 0 ? formatCountdown(otpSecondsLeft) : "Expired"}
              </span>
            </div>

            <div>
              <label htmlFor="verify-email" className="block text-xs font-bold text-slate-700 mb-1.5">
                Email address
              </label>
              <input
                id="verify-email"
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
              <label htmlFor="otp-code" className="block text-xs font-bold text-slate-700 mb-1.5">
                6-Digit Verification Code (OTP)
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={otp}
                onChange={(event) => {
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                  if (errorMessage) setErrorMessage(null);
                }}
                required
                autoComplete="one-time-code"
                className="w-full px-3.5 py-3 rounded-2xl border border-slate-300 bg-slate-50 text-center text-xl font-mono font-black tracking-[0.5em] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="000000"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-indigo-700 hover:from-emerald-700 hover:to-indigo-800 text-white font-bold text-xs uppercase tracking-wider shadow-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Verifying..." : "Verify Email Address"}
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                disabled={resending || otpSecondsLeft > 0}
                onClick={() => handleSendVerificationLink(email)}
                className="font-bold text-emerald-700 hover:text-emerald-800 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
              >
                {resending
                  ? "Sending..."
                  : otpSecondsLeft > 0
                  ? `Resend in ${otpSecondsLeft}s`
                  : "Send New Verification Link & Code"}
              </button>

              <button
                type="button"
                onClick={() => switchMode("login")}
                className="font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        ) : (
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
                  if (unverifiedEmail) setUnverifiedEmail(null);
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
                  A 6-digit verification code (valid for 1 minute) will be sent to your email. After verification, an administrator must approve your account before you can sign in.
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
        )}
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
