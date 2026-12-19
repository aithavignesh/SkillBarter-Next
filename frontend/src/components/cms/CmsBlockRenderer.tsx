import React from "react";
import Link from "next/link";
import type { CmsSection } from "@skillbarter/shared";
import { sanitizeDisplayHtml } from "../../lib/cmsServer";
import { ArrowRight, CheckCircle2, Compass, ShieldCheck } from "lucide-react";

const BG_CLASSES: Record<CmsSection["backgroundStyle"], string> = {
  light: "bg-white text-slate-900 dark:bg-[#171c26] dark:text-[#f2f5f8]",
  subtle: "bg-[#f7f7f5] text-slate-900 dark:bg-[#10141c] dark:text-[#f2f5f8]",
  dark: "bg-[#17233b] text-white",
  accent: "bg-gradient-to-br from-[#b71920] to-[#d31d24] text-white",
};

export function CmsBlockRenderer({
  section,
  liveStats,
  sectionId,
}: {
  section: CmsSection;
  liveStats?: { totalUsers: number; totalExchanges: number; completedExchanges: number; totalSkills: number };
  sectionId?: string;
}) {
  if (!section.visible) return null;

  const isDarkSurface = section.backgroundStyle === "dark" || section.backgroundStyle === "accent";
  const bgClass = BG_CLASSES[section.backgroundStyle || "light"];

  return (
    <section id={sectionId || section.id} className={`border-b border-slate-200/80 py-14 dark:border-[#2b3442] ${bgClass}`}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        {section.type === "hero" ? (
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              {section.badge && (
                <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${isDarkSurface ? "text-[#f3a6aa]" : "text-[#b71920] dark:text-[#ff858a]"}`}>
                  {section.badge}
                </p>
              )}
              <h1 className="mt-3 whitespace-pre-line text-4xl font-extrabold tracking-tight sm:text-5xl">
                {section.title}
              </h1>
              {section.subtitle && (
                <p className={`mt-4 max-w-2xl text-base leading-7 sm:text-lg ${isDarkSurface ? "text-slate-200" : "text-slate-600 dark:text-[#c3ccd7]"}`}>
                  {section.subtitle}
                </p>
              )}
              {(section.ctaPrimary?.label || section.ctaSecondary?.label) && (
                <div className="mt-7 flex flex-wrap gap-3">
                  {section.ctaPrimary?.label && (
                    <Link
                      href={section.ctaPrimary.href || "/register"}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#d31d24] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#b71920]"
                    >
                      {section.ctaPrimary.label}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                  {section.ctaSecondary?.label && (
                    <Link
                      href={section.ctaSecondary.href || "/about"}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-6 py-3 text-sm font-semibold ${
                        isDarkSurface
                          ? "border-white/30 text-white hover:bg-white/10"
                          : "border-slate-300 text-slate-800 hover:bg-slate-100 dark:border-[#354050] dark:text-[#edf2f7] dark:hover:bg-[#202733]"
                      }`}
                    >
                      {section.ctaSecondary.label}
                    </Link>
                  )}
                </div>
              )}
            </div>
            {section.mediaUrl && (
              <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-[#2b3442]">
                <img
                  src={section.mediaUrl}
                  alt={section.mediaAlt || section.title}
                  className="h-72 w-full object-cover sm:h-80"
                />
              </div>
            )}
          </div>
        ) : section.type === "stats" && liveStats ? (
          <div className="space-y-8">
            <div className="max-w-2xl">
              {section.badge && <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#f3a6aa]">{section.badge}</p>}
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">{section.title}</h2>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                ["Active Members", liveStats.totalUsers],
                ["Skills Listed", liveStats.totalSkills],
                ["Exchanges Created", liveStats.totalExchanges],
                ["Completed Exchanges", liveStats.completedExchanges],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
                  <span className="block text-3xl font-extrabold text-white">{value}</span>
                  <span className="mt-1 block text-xs font-medium text-slate-200">{label}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="max-w-3xl">
              {section.badge && (
                <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${isDarkSurface ? "text-[#f3a6aa]" : "text-[#b71920] dark:text-[#ff858a]"}`}>
                  {section.badge}
                </p>
              )}
              {section.title && <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>}
              {section.subtitle && (
                <p className={`mt-2 text-sm leading-6 sm:text-base ${isDarkSurface ? "text-slate-200" : "text-slate-600 dark:text-[#c3ccd7]"}`}>
                  {section.subtitle}
                </p>
              )}
            </div>

            {section.mediaUrl && (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-[#2b3442]">
                <img src={section.mediaUrl} alt={section.mediaAlt || section.title} className="max-h-96 w-full object-cover" />
              </div>
            )}

            {section.videoUrl && (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-[#2b3442]">
                <video controls className="w-full max-h-96 bg-black" src={section.videoUrl}>
                  <track kind="captions" />
                </video>
              </div>
            )}

            {section.body && (
              <div
                className={`prose max-w-none text-sm leading-7 sm:text-base ${isDarkSurface ? "prose-invert" : "dark:prose-invert"}`}
                dangerouslySetInnerHTML={{ __html: sanitizeDisplayHtml(section.body) }}
              />
            )}

            {section.items && section.items.length > 0 && (
              <div className={`grid gap-4 ${section.items.length === 2 ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
                {section.items.map((item) => (
                  <article
                    key={item.id}
                    className={`rounded-2xl border p-6 ${
                      isDarkSurface
                        ? "border-white/15 bg-white/10 text-white"
                        : "border-slate-200 bg-white text-slate-900 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#f2f5f8]"
                    }`}
                  >
                    {(item.badge || item.subtitle) && (
                      <p className={`text-[11px] font-bold uppercase tracking-wider ${isDarkSurface ? "text-[#f3a6aa]" : "text-[#b71920] dark:text-[#ff858a]"}`}>
                        {item.badge || item.subtitle}
                      </p>
                    )}
                    <div className="mt-2 flex items-start gap-2">
                      {section.type === "values" ? (
                        <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-[#d31d24]" aria-hidden="true" />
                      ) : section.type === "feature_grid" ? (
                        <Compass className="mt-1 h-4 w-4 shrink-0 text-[#d31d24]" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                      )}
                      <h3 className="text-base font-bold">{item.title}</h3>
                    </div>
                    {item.description && (
                      <p className={`mt-2 text-sm leading-6 ${isDarkSurface ? "text-slate-200" : "text-slate-600 dark:text-[#c3ccd7]"}`}>
                        {item.description}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}

            {(section.ctaPrimary?.label || section.ctaSecondary?.label) && (
              <div className="flex flex-wrap gap-3 pt-2">
                {section.ctaPrimary?.label && (
                  <Link
                    href={section.ctaPrimary.href || "/register"}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold ${
                      section.backgroundStyle === "accent"
                        ? "bg-white text-[#b71920] hover:bg-slate-100"
                        : "bg-[#d31d24] text-white hover:bg-[#b71920]"
                    }`}
                  >
                    {section.ctaPrimary.label}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
                {section.ctaSecondary?.label && (
                  <Link
                    href={section.ctaSecondary.href || "/about"}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold ${
                      isDarkSurface
                        ? "border-white/30 text-white hover:bg-white/10"
                        : "border-slate-300 text-slate-800 hover:bg-slate-100 dark:border-[#354050] dark:text-[#edf2f7]"
                    }`}
                  >
                    {section.ctaSecondary.label}
                  </Link>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
