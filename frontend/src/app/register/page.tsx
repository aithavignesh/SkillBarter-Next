"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { AlertCircle, ArrowRight, Eye, EyeOff, Repeat } from "lucide-react";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register({ displayName, email, phone, password });
      router.push("/onboarding");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to register");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#d31d24] focus:outline-none focus:ring-2 focus:ring-[#d31d24]/20 dark:border-[#354050] dark:bg-[#1b222d] dark:text-[#edf2f7]";

  return (
    <div className="signup-page min-h-[calc(100vh-140px)] px-5 py-12 sm:px-8 lg:py-16">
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
            Start exchanging skills
          </p>
          <h1 className="mt-3 max-w-md text-3xl font-semibold leading-tight tracking-[-0.045em] text-[#17233b] dark:text-[#f2f5f8] sm:text-4xl">
            Create your SkillBarter learning profile.
          </h1>
          <p className="mt-4 max-w-md text-[13px] leading-6 text-[#556277] dark:text-[#c3ccd7]">
            Join a peer-to-peer network built around sharing practical knowledge without currency or subscriptions.
          </p>

          <div className="mt-8 grid gap-3 border-l-2 border-[#d31d24] pl-4 text-xs text-[#556277] dark:text-[#c3ccd7]">
            <div>
              <span className="font-bold text-[#17233b] dark:text-[#f2f5f8]">1. Create account</span> — Basic credentials and mobile contact.
            </div>
            <div>
              <span className="font-bold text-[#17233b] dark:text-[#f2f5f8]">2. Build skill profile</span> — Choose what you teach and what you want to learn.
            </div>
            <div>
              <span className="font-bold text-[#17233b] dark:text-[#f2f5f8]">3. Match &amp; learn</span> — Connect with complementary peers and schedule sessions.
            </div>
          </div>
        </div>

        <div className="w-full min-w-0 lg:justify-self-end">
          <div className="auth-card w-full space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#2b3442] dark:bg-[#171c26] sm:p-9">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#f2f5f8]">
                Create an account
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-[#c3ccd7]">
                Already registered?{" "}
                <Link
                  href="/login"
                  className="rounded-sm font-semibold text-[#b71920] hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#ff858a]"
                >
                  Sign in
                </Link>
              </p>
            </div>

            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="register-display-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-[#c3ccd7]">
                    Full / Display Name
                  </label>
                  <input
                    id="register-display-name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={50}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className={inputClass}
                    placeholder="Alex Morgan"
                  />
                </div>
                <div>
                  <label htmlFor="register-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-[#c3ccd7]">
                    Email address
                  </label>
                  <input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    placeholder="alex@example.com"
                  />
                </div>
                <div>
                  <label htmlFor="register-phone" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-[#c3ccd7]">
                    Mobile number
                  </label>
                  <input
                    id="register-phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={inputClass}
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div>
                  <label htmlFor="register-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-[#c3ccd7]">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="register-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={100}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-11`}
                      placeholder="At least 8 chars, 1 uppercase, 1 number"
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
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-[#aab4c2]">
                    Must be at least 8 characters with uppercase, lowercase, and numbers.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#2b3442] dark:bg-[#10141c]">
                <ArrowRight aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#d31d24]" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#d31d24]">Next</p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-[#f2f5f8]">
                    Build your learning profile
                  </p>
                  <p className="mt-1 text-[11px] leading-5 text-slate-600 dark:text-[#c3ccd7]">
                    Next, we&apos;ll ask what you can teach, what you want to learn, and your preferred session format.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#d31d24] py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Creating account..." : "Create Account & Continue"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
