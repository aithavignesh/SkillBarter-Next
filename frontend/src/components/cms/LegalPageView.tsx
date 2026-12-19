import React from "react";
import Link from "next/link";
import type { CmsPageDto } from "@skillbarter/shared";
import { sanitizeDisplayHtml } from "../../lib/cmsServer";
import { AlertTriangle, FileText } from "lucide-react";

export function LegalPageView({
  page,
  fallbackTitle,
  fallbackSummary,
  otherDocHref,
  otherDocLabel,
}: {
  page: CmsPageDto | null;
  fallbackTitle: string;
  fallbackSummary: string;
  otherDocHref: string;
  otherDocLabel: string;
}) {
  const sections = (page?.sections || []).filter((s) => s.visible !== false).sort((a, b) => a.order - b.order);

  return (
    <main className="min-h-screen bg-[#f7f7f5] py-12 text-[#17233b] dark:bg-[#10141c] dark:text-[#f2f5f8]">
      <div className="mx-auto max-w-4xl space-y-8 px-5 sm:px-8">
        <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26] sm:p-10">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#b71920] dark:text-[#ff858a]">
            <FileText className="h-4 w-4" aria-hidden="true" /> Legal Documentation
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {page?.title || fallbackTitle}
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-[#c3ccd7]">
            {page?.summary || fallbackSummary}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-[#aab4c2]">
            {page?.effectiveDate && <span><strong>Effective Date:</strong> {page.effectiveDate}</span>}
            {page?.updatedAt && <span><strong>Last Updated:</strong> {new Date(page.updatedAt).toLocaleDateString()}</span>}
            <Link href={otherDocHref} className="font-bold text-[#b71920] hover:underline dark:text-[#ff858a]">
              Read {otherDocLabel} →
            </Link>
          </div>
        </header>

        {page?.legalReviewNote && (
          <div role="note" className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <strong>Counsel Review Notice:</strong> {page.legalReviewNote}
            </div>
          </div>
        )}

        {sections.length > 0 && (
          <nav aria-label="Document sections" className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2b3442] dark:bg-[#171c26]">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Contents</h2>
            <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              {sections.map((sec) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`} className="font-semibold text-[#b71920] hover:underline dark:text-[#ff858a]">
                    {sec.badge ? `${sec.badge}: ` : ""}{sec.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="space-y-6">
          {sections.length > 0 ? (
            sections.map((sec) => (
              <section
                key={sec.id}
                id={sec.id}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26] sm:p-8"
              >
                {sec.badge && <p className="text-[11px] font-bold uppercase tracking-wider text-[#b71920] dark:text-[#ff858a]">{sec.badge}</p>}
                <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-[#f2f5f8]">{sec.title}</h2>
                {sec.subtitle && <p className="mt-2 text-sm text-slate-500 dark:text-[#aab4c2]">{sec.subtitle}</p>}
                {sec.body && (
                  <div
                    className="prose prose-sm mt-4 max-w-none leading-7 text-slate-700 dark:prose-invert dark:text-[#c3ccd7]"
                    dangerouslySetInnerHTML={{ __html: sanitizeDisplayHtml(sec.body) }}
                  />
                )}
              </section>
            ))
          ) : (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-7 text-slate-700 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]">
              <p>{fallbackSummary}</p>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
