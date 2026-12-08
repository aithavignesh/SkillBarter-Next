"use client";

import React, { useEffect, useRef } from "react";
import { usePwa } from "../../context/PwaContext";
import { Download, RefreshCw, Share, PlusSquare, CheckCircle2, X, Repeat } from "lucide-react";

export function PwaInstallButton() {
  const { canInstallNatively, isIos, isStandalone, isInstalled, triggerInstall } = usePwa();

  if (isStandalone || isInstalled) return null;
  if (!canInstallNatively && !isIos) return null;

  return (
    <button
      type="button"
      onClick={() => void triggerInstall()}
      aria-label="Install SkillBarter App"
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d31d24]/30 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-[#b71920] transition-colors hover:bg-[#d31d24] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:border-[#ff858a]/30 dark:bg-[#2d1a1f] dark:text-[#ff858a] dark:hover:bg-[#d31d24] dark:hover:text-white"
    >
      <Download aria-hidden="true" className="h-3.5 w-3.5" />
      <span>Install App</span>
    </button>
  );
}

export function PwaInstallBanner() {
  const {
    canInstallNatively,
    isIos,
    isStandalone,
    isInstalled,
    installState,
    bannerDismissed,
    dismissBanner,
    triggerInstall,
  } = usePwa();

  if (isStandalone) return null;

  if (installState === "installed" || isInstalled) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mx-auto my-3 flex max-w-7xl items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 shadow-sm dark:border-emerald-900/60 dark:bg-[#162721] dark:text-emerald-200 sm:mx-6 lg:mx-8"
      >
        <div className="flex items-center gap-2">
          <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <p className="font-semibold">
            SkillBarter has been installed! Launch it anytime from your home screen or app drawer.
          </p>
        </div>
        <button
          type="button"
          onClick={dismissBanner}
          aria-label="Dismiss installation confirmation"
          className="rounded-lg p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (bannerDismissed || (!canInstallNatively && !isIos)) return null;

  return (
    <aside
      aria-label="Install SkillBarter mobile app"
      className="border-b border-slate-200 bg-white px-4 py-3 dark:border-[#2b3442] dark:bg-[#171c26] lg:hidden"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#d31d24] text-white shadow-sm">
            <Repeat aria-hidden="true" className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[#17233b] dark:text-[#f2f5f8]">
              Install SkillBarter App
            </p>
            <p className="truncate text-[11px] text-[#556277] dark:text-[#c3ccd7]">
              {isIos ? "Add to your iPhone Home Screen" : "Quick home-screen access"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void triggerInstall()}
            className="rounded-lg bg-[#d31d24] px-3 py-2 text-xs font-semibold text-white hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2"
          >
            Install App
          </button>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Dismiss install banner"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] dark:text-[#aab4c2] dark:hover:bg-[#202733]"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

export function PwaIosSheet() {
  const { iosModalOpen, setIosModalOpen } = usePwa();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!iosModalOpen) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIosModalOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [iosModalOpen, setIosModalOpen]);

  if (!iosModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ios-install-heading"
        className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#2b3442] dark:bg-[#171c26] sm:rounded-3xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d31d24] text-white">
              <Repeat aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <h2 id="ios-install-heading" className="text-base font-bold text-[#17233b] dark:text-[#f2f5f8]">
                Install SkillBarter on iOS
              </h2>
              <p className="text-xs text-[#556277] dark:text-[#c3ccd7]">
                Add SkillBarter directly to your Home Screen
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setIosModalOpen(false)}
            aria-label="Close iOS install instructions"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] dark:text-[#aab4c2] dark:hover:bg-[#202733]"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <ol className="mt-5 space-y-3 text-xs text-[#17233b] dark:text-[#edf2f7]">
          <li className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2b3442] dark:bg-[#10141c]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d31d24] text-[11px] font-bold text-white">
              1
            </span>
            <p className="pt-0.5 leading-5">
              Open <strong>SkillBarter</strong> in <strong>Safari</strong> on your iPhone or iPad.
            </p>
          </li>
          <li className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2b3442] dark:bg-[#10141c]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d31d24] text-[11px] font-bold text-white">
              2
            </span>
            <p className="pt-0.5 leading-5">
              Tap the <Share aria-hidden="true" className="mx-0.5 inline h-3.5 w-3.5 text-[#d31d24]" />{" "}
              <strong>Share</strong> button in Safari&apos;s toolbar.
            </p>
          </li>
          <li className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2b3442] dark:bg-[#10141c]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d31d24] text-[11px] font-bold text-white">
              3
            </span>
            <p className="pt-0.5 leading-5">
              Scroll down and select <PlusSquare aria-hidden="true" className="mx-0.5 inline h-3.5 w-3.5 text-[#d31d24]" />{" "}
              <strong>Add to Home Screen</strong>.
            </p>
          </li>
          <li className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2b3442] dark:bg-[#10141c]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d31d24] text-[11px] font-bold text-white">
              4
            </span>
            <p className="pt-0.5 leading-5">
              Tap <strong>Add</strong> in the top-right corner to install SkillBarter.
            </p>
          </li>
        </ol>

        <button
          type="button"
          onClick={() => setIosModalOpen(false)}
          className="mt-5 w-full rounded-xl bg-[#17233b] py-2.5 text-xs font-semibold text-white hover:bg-[#22314f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] dark:bg-[#d31d24]"
        >
          Got it
        </button>
      </section>
    </div>
  );
}

export function PwaUpdateBanner() {
  const { updateAvailable, applyingUpdate, applyUpdate, dismissUpdate } = usePwa();

  if (!updateAvailable) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-lg items-center justify-between gap-3 rounded-2xl border border-[#d31d24]/30 bg-[#17233b] px-4 py-3 text-xs text-white shadow-2xl lg:bottom-6"
    >
      <div className="min-w-0">
        <p className="font-bold">A new version of SkillBarter is available</p>
        <p className="mt-0.5 text-[11px] text-[#d5dbe5]">
          Update when ready to load the latest features and fixes.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          disabled={applyingUpdate}
          onClick={applyUpdate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#d31d24] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b71920] disabled:opacity-60"
        >
          <RefreshCw aria-hidden="true" className={`h-3.5 w-3.5 ${applyingUpdate ? "animate-spin" : ""}`} />
          {applyingUpdate ? "Updating..." : "Update"}
        </button>
        <button
          type="button"
          onClick={dismissUpdate}
          aria-label="Later"
          className="rounded-lg border border-white/20 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/10"
        >
          Later
        </button>
      </div>
    </div>
  );
}
