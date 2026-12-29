"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { sanitizeRedirectPath } from "../../utils/auth";
import { canAccessPage, getRoleHomeRoute } from "../../utils/rbac";
import {
  ButterflyAnchorId,
  ButterflyHandle,
  InteractiveButterfly,
} from "../../components/auth/InteractiveButterfly";

type AuthMode = "login" | "signup" | "verify";

interface SubmitSnapshot {
  mode: AuthMode;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  otp: string;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getPasswordStrength(value: string): {
  score: number;
  label: string;
  barClass: string;
  textClass: string;
} {
  if (!value) {
    return { score: 0, label: "", barClass: "bg-slate-200", textClass: "text-slate-400" };
  }
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value) || value.length >= 12) score += 1;

  if (score <= 1) {
    return { score: 1, label: "Weak", barClass: "bg-rose-500", textClass: "text-rose-600" };
  }
  if (score === 2) {
    return { score: 2, label: "Fair", barClass: "bg-amber-500", textClass: "text-amber-600" };
  }
  if (score === 3) {
    return { score: 3, label: "Good", barClass: "bg-teal-500", textClass: "text-teal-700" };
  }
  return { score: 4, label: "Strong", barClass: "bg-emerald-600", textClass: "text-emerald-700" };
}

function AuthFormSkeleton() {
  return (
    <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="hidden lg:block lg:col-span-5 rounded-[28px] bg-slate-900/90 h-[560px] motion-safe:animate-pulse motion-reduce:animate-none" />
      <div className="lg:col-span-7 flex items-center justify-center">
        <div className="w-full max-w-md rounded-[28px] bg-white/95 border border-slate-200 shadow-xl p-7 space-y-5 motion-safe:animate-pulse motion-reduce:animate-none">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-200" />
          <div className="h-5 w-48 mx-auto rounded-lg bg-slate-200" />
          <div className="h-11 w-full rounded-2xl bg-slate-100" />
          <div className="h-11 w-full rounded-xl bg-slate-100" />
          <div className="h-11 w-full rounded-xl bg-slate-100" />
          <div className="h-12 w-full rounded-2xl bg-emerald-200/70" />
        </div>
      </div>
    </div>
  );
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
  const [flyingSubmit, setFlyingSubmit] = useState(false);
  const [landedPulse, setLandedPulse] = useState<ButterflyAnchorId | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Shown ONLY on Sign-In page when an unverified user tries to log in (never shown to verified users)
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  // Shown when a user has verified their email, but is not yet approved by an administrator
  const [pendingApprovalBanner, setPendingApprovalBanner] = useState<string | null>(null);

  // Live 1-minute (60s) countdown for the active 6-digit OTP
  const [otpSecondsLeft, setOtpSecondsLeft] = useState<number>(queryVerify ? 60 : 0);

  // Refs for the interactive butterfly stage and landing targets
  const cardStageRef = useRef<HTMLDivElement | null>(null);
  const topPerchRef = useRef<HTMLDivElement | null>(null);
  const loginTabRef = useRef<HTMLButtonElement | null>(null);
  const signupTabRef = useRef<HTMLButtonElement | null>(null);
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const butterflyRef = useRef<ButterflyHandle | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  const anchorRefs = useMemo<Record<ButterflyAnchorId, React.RefObject<HTMLElement | null>>>(
    () => ({
      top: topPerchRef,
      "login-tab": loginTabRef,
      "signup-tab": signupTabRef,
      "submit-btn": submitBtnRef,
    }),
    []
  );

  useEffect(() => {
    if (otpSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setOtpSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpSecondsLeft]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const flashButtonLanding = useCallback((anchor: ButterflyAnchorId) => {
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    setLandedPulse(anchor);
    pulseTimerRef.current = window.setTimeout(() => {
      setLandedPulse(null);
      pulseTimerRef.current = null;
    }, 280);
  }, []);

  const switchMode = useCallback((nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
    setPendingApprovalBanner(null);
    if (nextMode !== "login") {
      setUnverifiedEmail(null);
    }
  }, []);

  const handleModeButtonClick = useCallback(
    (nextMode: "login" | "signup") => {
      if (loading || redirecting || flyingSubmit) return;
      const anchor: ButterflyAnchorId = nextMode === "login" ? "login-tab" : "signup-tab";
      if (butterflyRef.current) {
        butterflyRef.current.flyTo(anchor, () => {
          flashButtonLanding(anchor);
          switchMode(nextMode);
        });
      } else {
        switchMode(nextMode);
      }
    },
    [flashButtonLanding, flyingSubmit, loading, redirecting, switchMode]
  );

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
      butterflyRef.current?.flyTo("top");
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

  const executeAuthSubmit = useCallback(
    async (snapshot: SubmitSnapshot) => {
      setFlyingSubmit(false);
      setErrorMessage(null);
      setSuccessMessage(null);

      if (snapshot.mode === "verify") {
        const cleanOtp = snapshot.otp.replace(/\D/g, "");
        if (cleanOtp.length !== 6) {
          setErrorMessage("Please enter the 6-digit verification code sent to your email.");
          return;
        }

        setLoading(true);
        try {
          const response = await fetch("/api/auth/verify-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: snapshot.email.trim(), otp: cleanOtp }),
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
          butterflyRef.current?.flyTo("top");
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

      if (snapshot.mode === "signup" && snapshot.password !== snapshot.confirmPassword) {
        setErrorMessage("Passwords do not match.");
        return;
      }

      setLoading(true);
      try {
        const endpoint =
          snapshot.mode === "login" ? "/api/auth/login" : "/api/auth/signup";
        const body =
          snapshot.mode === "login"
            ? { email: snapshot.email.trim(), password: snapshot.password }
            : {
                name: snapshot.name.trim(),
                email: snapshot.email.trim(),
                password: snapshot.password,
                confirmPassword: snapshot.confirmPassword,
              };

        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
          if (
            snapshot.mode === "login" &&
            data.code === "EMAIL_NOT_VERIFIED" &&
            data.emailVerified === false
          ) {
            setUnverifiedEmail(data.email || snapshot.email.trim());
            setPendingApprovalBanner(null);
            setErrorMessage(data.message || "Email verification required.");
          } else if (
            snapshot.mode === "login" &&
            data.code === "ACCOUNT_PENDING_APPROVAL"
          ) {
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

        if (snapshot.mode === "signup") {
          setPassword("");
          setConfirmPassword("");
          setOtp("");
          setUnverifiedEmail(null);
          setOtpSecondsLeft(data.emailSent ? Number(data.otpExpiresInSeconds) || 60 : 0);
          setMode("verify");
          butterflyRef.current?.flyTo("top");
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
        }, 120);
      } catch (error) {
        console.error("Authentication request error:", error);
        setErrorMessage("Unable to connect to the authentication service.");
        setLoading(false);
      }
    },
    [fromTarget]
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (loading || redirecting || flyingSubmit) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    if (formRef.current && !formRef.current.reportValidity()) {
      return;
    }

    if (mode === "verify") {
      const cleanOtp = otp.replace(/\D/g, "");
      if (cleanOtp.length !== 6) {
        setErrorMessage("Please enter the 6-digit verification code sent to your email.");
        return;
      }
    }

    if (mode === "signup" && password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    const snapshot: SubmitSnapshot = {
      mode,
      name,
      email,
      password,
      confirmPassword,
      otp,
    };

    if (butterflyRef.current && submitBtnRef.current) {
      setFlyingSubmit(true);
      butterflyRef.current.flyTo("submit-btn", () => {
        flashButtonLanding("submit-btn");
        void executeAuthSubmit(snapshot);
      });
    } else {
      void executeAuthSubmit(snapshot);
    }
  };

  const passwordStrength = useMemo(
    () => (mode === "signup" ? getPasswordStrength(password) : null),
    [mode, password]
  );

  const passwordsMatch =
    mode === "signup" &&
    confirmPassword.length > 0 &&
    password === confirmPassword;

  const isBusy = loading || redirecting || flyingSubmit;

  return (
    <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
      {/* Left Institutional Showcase Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between rounded-[28px] bg-gradient-to-br from-slate-950 via-emerald-950 to-teal-950 text-white p-8 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.45)] border border-emerald-500/20 relative overflow-hidden min-h-[560px]">
        {/* Pure CSS Ambient Light Accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-emerald-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 w-64 h-64 rounded-full bg-indigo-500/25 blur-3xl"
        />

        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-indigo-600 text-white font-black text-base tracking-tight shadow-lg shadow-emerald-950/50 ring-1 ring-white/25">
              LNH
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                Official School Portal
              </p>
              <h2 className="text-lg font-black tracking-tight text-white leading-snug">
                Lady Nusrat Haroon School
              </h2>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <h3 className="text-3xl font-black tracking-tight leading-tight text-white">
              Fast, unified school management &amp; billing.
            </h3>
            <p className="text-sm text-emerald-100/75 leading-relaxed">
              Manage student records, attendance sheets, fee structures, monthly &amp; consolidated vouchers, and transparent audit trails in one responsive workspace.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.06] border border-white/10">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </span>
              <div>
                <p className="text-xs font-bold text-white">Role-Tailored Workspace</p>
                <p className="text-[11px] text-emerald-100/70 mt-0.5">
                  Dedicated views for Administrators, Cashiers, Teachers, and Students.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.06] border border-white/10">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </span>
              <div>
                <p className="text-xs font-bold text-white">Two-Gate Account Security</p>
                <p className="text-[11px] text-emerald-100/70 mt-0.5">
                  6-digit email OTP verification plus mandatory administrator approval.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.06] border border-white/10">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-400/20 text-indigo-200">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </span>
              <div>
                <p className="text-xs font-bold text-white">Tamper-Proof Vouchers &amp; Receipts</p>
                <p className="text-[11px] text-emerald-100/70 mt-0.5">
                  Sequential billing records with instant audit tracking across every module.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-[11px] text-emerald-200/80">
          <span className="inline-flex items-center gap-2 font-semibold">
            <span className="h-2 w-2 rounded-full bg-emerald-400 motion-safe:animate-pulse motion-reduce:animate-none" />
            Portal Online &amp; Ready
          </span>
          <span className="font-mono text-[10px] text-emerald-200/60">LNH PORTAL</span>
        </div>
      </aside>

      {/* Right Interactive Auth Card with Perched Butterfly Stage */}
      <div className="lg:col-span-7 flex justify-center">
        <div ref={cardStageRef} className="relative w-full max-w-md pt-10">
          {/* Interactive Butterfly Overlay (perches on top & flies to clicked buttons) */}
          <InteractiveButterfly
            ref={butterflyRef}
            stageRef={cardStageRef}
            anchorRefs={anchorRefs}
            initialAnchor="top"
          />

          {/* Subtle Top Perch Crest right on top of the Auth Card */}
          <div
            ref={topPerchRef}
            aria-hidden="true"
            className="absolute top-7 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 border border-emerald-200/80 shadow-xs"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-emerald-700/90">
              LNH Access
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          </div>

          <div className="relative bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-[28px] shadow-[0_24px_64px_-22px_rgba(15,23,42,0.18)] overflow-hidden">
            {/* Crisp Top Brand Ribbon */}
            <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600" />

            <div className="p-6 sm:p-8 pt-7">
              {/* Header */}
              <div className="text-center mb-6">
                <div className="inline-flex lg:hidden items-center justify-center w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 text-white font-black text-base tracking-tight shadow-md shadow-emerald-900/20 mb-3">
                  LNH
                </div>
                <p className="lg:hidden text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-700 mb-1">
                  Lady Nusrat Haroon School
                </p>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                  {mode === "login"
                    ? "Welcome back"
                    : mode === "signup"
                    ? "Create your account"
                    : "Verify your email"}
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  {mode === "login"
                    ? "Sign in to your Lady Nusrat Haroon School portal"
                    : mode === "signup"
                    ? "Register for portal access with email OTP & admin approval"
                    : "Enter the 6-digit code sent to your inbox"}
                </p>
              </div>

              {/* Sliding Segmented Sign-In / Sign-Up Switcher */}
              <div
                role="group"
                aria-label="Authentication mode"
                className="relative grid grid-cols-2 p-1.5 mb-5 rounded-2xl bg-slate-100/90 border border-slate-200/70"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-xl bg-white shadow-sm ring-1 ring-slate-900/5 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                    mode === "signup" ? "translate-x-full" : "translate-x-0"
                  } ${mode === "verify" ? "opacity-0" : "opacity-100"}`}
                />
                <button
                  ref={loginTabRef}
                  type="button"
                  aria-pressed={mode === "login"}
                  disabled={isBusy}
                  onClick={() => handleModeButtonClick("login")}
                  className={`relative z-10 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold transition-all duration-150 motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 cursor-pointer disabled:cursor-not-allowed ${
                    mode === "login"
                      ? "text-slate-900"
                      : "text-slate-500 hover:text-slate-800"
                  } ${
                    landedPulse === "login-tab"
                      ? "ring-2 ring-emerald-400/80 scale-[0.98]"
                      : ""
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                  </svg>
                  <span>Sign In</span>
                </button>
                <button
                  ref={signupTabRef}
                  type="button"
                  aria-pressed={mode === "signup"}
                  disabled={isBusy}
                  onClick={() => handleModeButtonClick("signup")}
                  className={`relative z-10 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold transition-all duration-150 motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 cursor-pointer disabled:cursor-not-allowed ${
                    mode === "signup"
                      ? "text-slate-900"
                      : "text-slate-500 hover:text-slate-800"
                  } ${
                    landedPulse === "signup-tab"
                      ? "ring-2 ring-emerald-400/80 scale-[0.98]"
                      : ""
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                  <span>Sign Up</span>
                </button>
              </div>

              {/* Error Alert + Conditional Verify Your Account Button */}
              {errorMessage && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="auth-panel-reveal mb-4 p-3.5 rounded-2xl bg-rose-50/95 border border-rose-200 text-rose-800 text-xs space-y-2.5"
                >
                  <div className="flex items-start gap-2">
                    <svg className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="leading-relaxed font-medium">{errorMessage}</p>
                  </div>
                  {/* Conditional Verify Your Account button: shown ONLY on Sign-In for unverified accounts */}
                  {mode === "login" && unverifiedEmail && (
                    <button
                      type="button"
                      disabled={resending || isBusy}
                      onClick={() => handleSendVerificationLink(unverifiedEmail)}
                      className="w-full py-2.5 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-[0.99] motion-reduce:transition-none motion-reduce:transform-none text-white font-bold text-xs uppercase tracking-wider shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      {resending ? "Sending Verification Link..." : "Verify Your Account"}
                    </button>
                  )}
                </div>
              )}

              {/* Pending Administrator Approval Banner */}
              {pendingApprovalBanner && (
                <div
                  role="status"
                  aria-live="polite"
                  className="auth-panel-reveal mb-4 p-4 rounded-2xl bg-amber-50/95 border border-amber-300/90 text-amber-950 text-xs space-y-2.5"
                >
                  <div className="flex items-center gap-2 font-black text-amber-900">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 motion-safe:animate-pulse motion-reduce:animate-none shrink-0" />
                    <span>Awaiting Administrator Approval</span>
                  </div>
                  <p className="leading-relaxed text-amber-900/90">{pendingApprovalBanner}</p>
                  <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] font-bold">
                    <div className="px-2 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-center">
                      ✓ 1. Created
                    </div>
                    <div className="px-2 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-center">
                      ✓ 2. Verified
                    </div>
                    <div className="px-2 py-1.5 rounded-lg bg-amber-200/85 text-amber-950 text-center">
                      ⏳ 3. Approval
                    </div>
                  </div>
                </div>
              )}

              {/* Success Alert */}
              {successMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className="auth-panel-reveal mb-4 p-3.5 rounded-2xl bg-emerald-50/95 border border-emerald-200 text-emerald-800 text-xs leading-relaxed flex items-start gap-2"
                >
                  <svg className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="font-medium">{successMessage}</span>
                </div>
              )}

              {/* Auth Forms */}
              {mode === "verify" ? (
                <form
                  ref={formRef}
                  key="verify-form"
                  onSubmit={handleSubmit}
                  className="auth-panel-reveal"
                >
                  <fieldset
                    disabled={isBusy}
                    aria-busy={isBusy}
                    className="space-y-4 border-0 p-0 m-0 min-w-0"
                  >
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 flex items-center justify-between text-xs">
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
                      <label
                        htmlFor="verify-email"
                        className="block text-xs font-bold text-slate-700 mb-1.5"
                      >
                        Email address
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                        </span>
                        <input
                          id="verify-email"
                          type="email"
                          value={email}
                          readOnly={isBusy}
                          onChange={(event) => {
                            if (isBusy) return;
                            setEmail(event.target.value);
                            if (errorMessage) setErrorMessage(null);
                          }}
                          required
                          autoComplete="email"
                          className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300/90 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-150 motion-reduce:transition-none focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 disabled:opacity-75 disabled:cursor-not-allowed"
                          placeholder="name@school.edu"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="otp-code"
                        className="block text-xs font-bold text-slate-700 mb-1.5"
                      >
                        6-Digit Verification Code (OTP)
                      </label>
                      <input
                        id="otp-code"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        value={otp}
                        readOnly={isBusy}
                        onChange={(event) => {
                          if (isBusy) return;
                          setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                          if (errorMessage) setErrorMessage(null);
                        }}
                        required
                        autoComplete="one-time-code"
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-300/90 bg-slate-50/70 text-center text-xl font-mono font-black tracking-[0.5em] text-slate-900 placeholder:text-slate-300 transition-all duration-150 motion-reduce:transition-none focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 disabled:opacity-75 disabled:cursor-not-allowed"
                        placeholder="000000"
                      />
                    </div>

                    <button
                      ref={submitBtnRef}
                      type="submit"
                      disabled={isBusy || otp.length !== 6}
                      className={`w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 hover:brightness-105 active:scale-[0.99] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-emerald-900/20 transition-all duration-150 motion-reduce:transition-none motion-reduce:transform-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                        landedPulse === "submit-btn"
                          ? "ring-4 ring-emerald-400/50 scale-[0.985]"
                          : ""
                      }`}
                    >
                      {(loading || flyingSubmit) && (
                        <span className="h-3.5 w-3.5 rounded-full border-2 border-white/40 border-t-white motion-safe:animate-spin motion-reduce:animate-none" />
                      )}
                      <span>{loading ? "Verifying..." : "Verify Email Address"}</span>
                    </button>

                    <div className="flex items-center justify-between pt-1.5 text-xs">
                      <button
                        type="button"
                        disabled={isBusy || resending || otpSecondsLeft > 0}
                        onClick={() => handleSendVerificationLink(email)}
                        className="font-bold text-emerald-700 hover:text-emerald-800 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed transition-colors motion-reduce:transition-none"
                      >
                        {resending
                          ? "Sending..."
                          : otpSecondsLeft > 0
                          ? `Resend in ${otpSecondsLeft}s`
                          : "Send New Verification Link & Code"}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModeButtonClick("login")}
                        className="font-semibold text-slate-500 hover:text-slate-800 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors motion-reduce:transition-none"
                      >
                        Back to Sign In
                      </button>
                    </div>
                  </fieldset>
                </form>
              ) : (
                <form
                  ref={formRef}
                  key={mode}
                  onSubmit={handleSubmit}
                  className="auth-panel-reveal"
                >
                  <fieldset
                    disabled={isBusy}
                    aria-busy={isBusy}
                    className="space-y-3.5 border-0 p-0 m-0 min-w-0"
                  >
                    {mode === "signup" && (
                      <div>
                        <label
                          htmlFor="name"
                          className="block text-xs font-bold text-slate-700 mb-1.5"
                        >
                          Full name
                        </label>
                        <div className="relative">
                          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                          </span>
                          <input
                            id="name"
                            value={name}
                            readOnly={isBusy}
                            onChange={(event) => {
                              if (isBusy) return;
                              setName(event.target.value);
                              if (errorMessage) setErrorMessage(null);
                            }}
                            required
                            autoComplete="name"
                            className="w-full pl-10 pr-3.5 py-2.5 sm:py-3 rounded-xl border border-slate-300/90 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-150 motion-reduce:transition-none focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 disabled:opacity-75 disabled:cursor-not-allowed"
                            placeholder="Your full name"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="email"
                        className="block text-xs font-bold text-slate-700 mb-1.5"
                      >
                        Email address
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                        </span>
                        <input
                          id="email"
                          type="email"
                          value={email}
                          readOnly={isBusy}
                          onChange={(event) => {
                            if (isBusy) return;
                            setEmail(event.target.value);
                            if (errorMessage) setErrorMessage(null);
                            if (unverifiedEmail) setUnverifiedEmail(null);
                          }}
                          required
                          autoComplete="email"
                          className="w-full pl-10 pr-3.5 py-2.5 sm:py-3 rounded-xl border border-slate-300/90 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-150 motion-reduce:transition-none focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 disabled:opacity-75 disabled:cursor-not-allowed"
                          placeholder="name@school.edu"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="password"
                          className="block text-xs font-bold text-slate-700"
                        >
                          Password
                        </label>
                        {passwordStrength && passwordStrength.label && (
                          <span className={`text-[10px] font-extrabold uppercase tracking-wider ${passwordStrength.textClass}`}>
                            {passwordStrength.label}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                          </svg>
                        </span>
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          readOnly={isBusy}
                          onChange={(event) => {
                            if (isBusy) return;
                            setPassword(event.target.value);
                            if (errorMessage) setErrorMessage(null);
                          }}
                          required
                          minLength={8}
                          maxLength={128}
                          autoComplete={mode === "login" ? "current-password" : "new-password"}
                          className="w-full pl-10 pr-11 py-2.5 sm:py-3 rounded-xl border border-slate-300/90 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-150 motion-reduce:transition-none focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 disabled:opacity-75 disabled:cursor-not-allowed"
                          placeholder="At least 8 characters"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setShowPassword((visible) => !visible)}
                          className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-700 transition-colors motion-reduce:transition-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          )}
                        </button>
                      </div>
                      {passwordStrength && password.length > 0 && (
                        <div className="grid grid-cols-4 gap-1 mt-1.5" aria-hidden="true">
                          {[1, 2, 3, 4].map((segment) => (
                            <span
                              key={segment}
                              className={`h-1 rounded-full transition-colors duration-200 motion-reduce:transition-none ${
                                segment <= passwordStrength.score
                                  ? passwordStrength.barClass
                                  : "bg-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {mode === "signup" && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="confirmPassword"
                            className="block text-xs font-bold text-slate-700"
                          >
                            Confirm password
                          </label>
                          {confirmPassword.length > 0 && (
                            <span
                              className={`text-[10px] font-bold ${
                                passwordsMatch ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {passwordsMatch ? "✓ Matches" : "Does not match"}
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                          </span>
                          <input
                            id="confirmPassword"
                            type={showPassword ? "text" : "password"}
                            value={confirmPassword}
                            readOnly={isBusy}
                            onChange={(event) => {
                              if (isBusy) return;
                              setConfirmPassword(event.target.value);
                              if (errorMessage) setErrorMessage(null);
                            }}
                            required
                            minLength={8}
                            maxLength={128}
                            autoComplete="new-password"
                            className="w-full pl-10 pr-3.5 py-2.5 sm:py-3 rounded-xl border border-slate-300/90 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-150 motion-reduce:transition-none focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 disabled:opacity-75 disabled:cursor-not-allowed"
                            placeholder="Repeat your password"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                          A 6-digit verification code (valid for 1 minute) will be sent to your email. After verification, an administrator must approve your account before you can sign in.
                        </p>
                      </div>
                    )}

                    <div className="pt-1">
                      <button
                        ref={submitBtnRef}
                        type="submit"
                        disabled={isBusy}
                        className={`w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 hover:brightness-105 active:scale-[0.99] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-emerald-900/20 transition-all duration-150 motion-reduce:transition-none motion-reduce:transform-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                          landedPulse === "submit-btn"
                            ? "ring-4 ring-emerald-400/55 scale-[0.985]"
                            : ""
                        }`}
                      >
                        {isBusy ? (
                          <>
                            <span className="h-3.5 w-3.5 rounded-full border-2 border-white/40 border-t-white motion-safe:animate-spin motion-reduce:animate-none" />
                            <span>
                              {redirecting
                                ? "Entering Portal..."
                                : mode === "login"
                                ? "Signing In..."
                                : "Creating Account..."}
                            </span>
                          </>
                        ) : (
                          <>
                            <span>{mode === "login" ? "Sign In" : "Create Account"}</span>
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                          </>
                        )}
                      </button>
                    </div>
                  </fieldset>
                </form>
              )}

              {/* Quick Switch Footer Link */}
              {mode !== "verify" && (
                <div className="mt-5 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
                  {mode === "login" ? (
                    <>
                      New to the portal?{" "}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModeButtonClick("signup")}
                        className="font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer disabled:opacity-50"
                      >
                        Create an account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{" "}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModeButtonClick("login")}
                        className="font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer disabled:opacity-50"
                      >
                        Sign in instead
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div
      className="relative min-h-[calc(100vh-10rem)] flex items-center justify-center px-4 py-10 sm:py-14 overflow-x-clip"
      style={{
        backgroundImage:
          "radial-gradient(circle at 14% 18%, rgba(16, 185, 129, 0.14), transparent 42%), radial-gradient(circle at 86% 16%, rgba(99, 102, 241, 0.14), transparent 40%), radial-gradient(circle at 52% 92%, rgba(20, 184, 166, 0.12), transparent 44%)",
      }}
    >
      <Suspense fallback={<AuthFormSkeleton />}>
        <AuthForm />
      </Suspense>
    </div>
  );
}
