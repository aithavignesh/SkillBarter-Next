"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import type { AuthUser } from "@skillbarter/shared";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Mail, Phone, Repeat } from "lucide-react";

type Mode = "phone" | "emailOtp" | "password";

function getPostLoginPath(user: AuthUser): string {
  if (!user.onboardingCompleted) return "/onboarding";
  return user.role === "owner" || user.role === "admin" ? "/admin" : "/dashboard";
}

export default function LoginPage() {
  const router = useRouter();
  const { login, requestPhoneOtp, verifyPhoneOtp, requestEmailOtp, verifyEmailOtp, loading: authLoading } = useAuth();
  const [mode, setMode] = useState<Mode>("phone");
  const [phone, setPhone] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [email, setEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    const update = () => setCooldownSeconds(Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  const startCooldown = () => setCooldownUntil(Date.now() + 60_000);
  const busy = loading || authLoading;

  useEffect(() => {
    const verified = new URLSearchParams(window.location.search).get("verified");
    if (verified === "1") setNotice("Your email has been verified. You can now sign in.");
    if (verified === "0") setError("This verification link is invalid or expired.");
  }, []);

  const run = async (action: () => Promise<void>) => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await action();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const submitPhone = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15) {
        throw new Error("Enter a valid mobile number with country code, e.g. +919876543210.");
      }
      const normalized = phone.trim().startsWith("+") ? phone.trim().replace(/[\s()-]/g, "") : `+91${digits}`;
      if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
        throw new Error("Enter a valid mobile number with country code.");
      }
      const result = await requestPhoneOtp(normalized);
      setPhone(result.phone || normalized);
      setChallengeId(result.challengeId);
      startCooldown();
      setNotice("If this number belongs to a registered account, an OTP has been requested. Check your SMS.");
    });
  };

  const verifyPhone = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      if (!challengeId) throw new Error("Request a new OTP first.");
      const signedInUser = await verifyPhoneOtp(phone.trim(), phoneOtp.trim(), challengeId);
      router.push(getPostLoginPath(signedInUser));
    });
  };

  const submitEmailOtp = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      if (!emailOtpSent) {
        await requestEmailOtp(email.trim());
        startCooldown();
        setEmailOtpSent(true);
        setNotice("If an account exists for this email, a one-time code has been sent.");
        return;
      }
      if (!/^\d{6}$/.test(emailOtp.trim())) throw new Error("Enter the complete 6-digit email OTP.");
      const signedInUser = await verifyEmailOtp(email.trim(), emailOtp.trim());
      router.push(getPostLoginPath(signedInUser));
    });
  };

  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const signedInUser = await login({ email: email.trim(), password });
      router.push(getPostLoginPath(signedInUser));
    });
  };

  const tabClass = (active: boolean) =>
    `flex-1 rounded-lg px-2 py-2.5 text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 ${
      active
        ? "bg-[#d31d24] text-white shadow"
        : "text-slate-600 hover:bg-slate-100 dark:text-[#c3ccd7] dark:hover:bg-[#202733]"
    }`;
  const inputClass =
    "mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#d31d24] focus:outline-none focus:ring-2 focus:ring-[#d31d24]/20 dark:border-[#354050] dark:bg-[#1b222d] dark:text-[#edf2f7]";

  return (
    <div className="login-page min-h-[calc(100vh-140px)] px-5 py-12 sm:px-8 lg:py-16">
      <div className="mx-auto grid w-full min-w-0 max-w-6xl grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_31rem] lg:items-start lg:gap-14">
        <div className="min-w-0 lg:sticky lg:top-24">
          <Link href="/" className="inline-flex items-center gap-3 rounded-lg" aria-label="SkillBarter home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17233b] text-white dark:bg-[#d31d24]">
              <Repeat aria-hidden="true" className="h-5 w-5" />
            </span>
            <span className="text-[18px] font-bold tracking-[-0.04em] text-[#17233b] dark:text-[#f2f5f8]">
              Skill<span className="text-[#d31d24]">Barter</span>
            </span>
          </Link>
          <p className="mt-10 text-[10px] font-bold uppercase tracking-[0.2em] text-[#d31d24]">
            Peer learning, one exchange at a time
          </p>
          <h1 className="mt-3 max-w-md text-3xl font-semibold leading-tight tracking-[-0.045em] text-[#17233b] dark:text-[#f2f5f8] sm:text-4xl">
            Welcome back to your learning network.
          </h1>
          <p className="mt-4 max-w-md text-[13px] leading-6 text-[#556277] dark:text-[#c3ccd7]">
            Sign in to continue learning, teaching and finding your next peer.
          </p>
          <div className="mt-8 border-l-2 border-[#d31d24] pl-4 text-[12px] leading-5 text-[#556277] dark:text-[#c3ccd7]">
            <p className="font-semibold text-[#17233b] dark:text-[#f2f5f8]">Your next useful conversation is close.</p>
            <p className="mt-1">Choose any available sign-in method: mobile OTP verification, email OTP, or email and password.</p>
          </div>
        </div>

        <div className="w-full min-w-0 lg:justify-self-end">
          <div className="auth-card w-full space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#2b3442] dark:bg-[#171c26] sm:p-8">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#10141c]" role="tablist" aria-label="Sign-in method">
              <button type="button" role="tab" aria-selected={mode === "phone"} onClick={() => { setMode("phone"); setError(null); setNotice(null); }} className={tabClass(mode === "phone")}>
                <Phone aria-hidden="true" className="mr-1 inline h-4 w-4" />Mobile OTP
              </button>
              <button type="button" role="tab" aria-selected={mode === "emailOtp"} onClick={() => { setMode("emailOtp"); setError(null); setNotice(null); }} className={tabClass(mode === "emailOtp")}>
                <Mail aria-hidden="true" className="mr-1 inline h-4 w-4" />Email OTP
              </button>
              <button type="button" role="tab" aria-selected={mode === "password"} onClick={() => { setMode("password"); setError(null); setNotice(null); }} className={tabClass(mode === "password")}>
                <KeyRound aria-hidden="true" className="mr-1 inline h-4 w-4" />Password
              </button>
            </div>

            {notice && (
              <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{notice}</p>
              </div>
            )}
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {mode === "phone" && (
              <form className="space-y-5" onSubmit={challengeId ? verifyPhone : submitPhone}>
                <div>
                  <label htmlFor="phone" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-[#c3ccd7]">
                    Mobile number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setChallengeId("");
                    }}
                    className={inputClass}
                    placeholder="+91 98765 43210"
                  />
                </div>
                {challengeId && (
                  <div>
                    <label htmlFor="phoneOtp" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-[#c3ccd7]">
                      6-digit SMS OTP
                    </label>
                    <input
                      id="phoneOtp"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      value={phoneOtp}
                      onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className={inputClass}
                      placeholder="Enter OTP"
                    />
                  </div>
                )}
                <button
                  disabled={busy || (!challengeId && cooldownSeconds > 0)}
                  type="submit"
                  className="w-full rounded-xl bg-[#d31d24] py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 disabled:opacity-50"
                >
                  {busy ? "Please wait…" : challengeId ? "Verify OTP & Sign In" : cooldownSeconds > 0 ? `Resend available in ${cooldownSeconds}s` : "Send OTP"}
                </button>
                {challengeId && (
                  <button
                    type="button"
                    onClick={() => {
                      setChallengeId("");
                      setPhoneOtp("");
                      setNotice(null);
                    }}
                    className="w-full rounded-sm text-sm font-semibold text-[#b71920] hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2"
                  >
                    Change number / resend OTP
                  </button>
                )}
              </form>
            )}

            {mode === "emailOtp" && (
              <form className="space-y-5" onSubmit={submitEmailOtp}>
                <div>
                  <label htmlFor="emailOtpAddress" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-[#c3ccd7]">
                    Email address
                  </label>
                  <input
                    id="emailOtpAddress"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    placeholder="you@example.com"
                  />
                </div>
                {emailOtpSent && (
                  <div>
                    <label htmlFor="emailOtp" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-[#c3ccd7]">
                      6-digit email OTP
                    </label>
                    <input
                      id="emailOtp"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      value={emailOtp}
                      onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className={inputClass}
                      placeholder="Enter OTP"
                    />
                  </div>
                )}
                <button
                  disabled={busy || (!emailOtpSent && cooldownSeconds > 0)}
                  type="submit"
                  className="w-full rounded-xl bg-[#d31d24] py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 disabled:opacity-50"
                >
                  {busy ? "Please wait…" : emailOtpSent ? "Verify OTP & Sign In" : cooldownSeconds > 0 ? `Resend available in ${cooldownSeconds}s` : "Send Email OTP"}
                </button>
                {emailOtpSent && (
                  <button
                    type="button"
                    onClick={() => {
                      setEmailOtpSent(false);
                      setEmailOtp("");
                      setNotice(null);
                    }}
                    className="w-full rounded-sm text-sm font-semibold text-[#b71920] hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2"
                  >
                    Use a different email / request a new code
                  </button>
                )}
              </form>
            )}

            {mode === "password" && (
              <form className="space-y-5" onSubmit={submitPassword}>
                <div>
                  <label htmlFor="passwordEmail" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-[#c3ccd7]">
                    Email address
                  </label>
                  <input
                    id="passwordEmail"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-[#c3ccd7]">
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="rounded-sm text-xs font-semibold text-[#b71920] hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#ff858a]"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-11`}
                      placeholder="Your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Hide characters" : "Show characters"}
                      aria-pressed={showPassword}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-500 hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24]"
                    >
                      {showPassword ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button
                  disabled={busy}
                  type="submit"
                  className="w-full rounded-xl bg-[#d31d24] py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 disabled:opacity-50"
                >
                  {busy ? "Signing in…" : "Sign In"}
                </button>
              </form>
            )}

            <p className="border-t border-slate-100 pt-5 text-center text-sm text-slate-600 dark:border-[#2b3442] dark:text-[#c3ccd7]">
              New to SkillBarter?{" "}
              <Link
                href="/register"
                className="rounded-sm font-semibold text-[#b71920] hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#ff858a]"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
