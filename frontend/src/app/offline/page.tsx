"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Repeat, Wifi, WifiOff, ArrowRight, ShieldCheck } from "lucide-react";

export default function OfflinePage() {
  const [online, setOnline] = useState(false);

  useEffect(() => {
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-140px)] max-w-2xl items-center justify-center px-4 py-12 sm:px-6">
      <section className="w-full rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm dark:border-[#2b3442] dark:bg-[#171c26] sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d31d24] text-white shadow-sm">
          {online ? (
            <Wifi aria-hidden="true" className="h-7 w-7" />
          ) : (
            <WifiOff aria-hidden="true" className="h-7 w-7" />
          )}
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#d31d24]">
          <Repeat aria-hidden="true" className="h-3.5 w-3.5" />
          SkillBarter App
        </div>

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#17233b] dark:text-[#f2f5f8] sm:text-3xl">
          {online ? "You are back online" : "You are currently offline"}
        </h1>

        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#556277] dark:text-[#c3ccd7]">
          {online
            ? "Your internet connection has been restored. Reload to return to live SkillBarter features."
            : "Live SkillBarter features—such as authentication, messages, exchanges, profiles, and notifications—require an active internet connection."}
        </p>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-[#556277] dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#c3ccd7]">
          <p className="flex items-center gap-1.5 font-semibold text-[#17233b] dark:text-[#f2f5f8]">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-[#d31d24]" />
            Privacy-safe offline mode
          </p>
          <p className="mt-1 leading-5">
            For your security, SkillBarter never caches private messages, account details, or authenticated API responses offline. Previously visited public pages may remain readable.
          </p>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#d31d24] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2"
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            {online ? "Reload SkillBarter" : "Try Again"}
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#17233b] transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:border-[#354050] dark:bg-[#1b222d] dark:text-[#edf2f7]"
          >
            Public Home <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
