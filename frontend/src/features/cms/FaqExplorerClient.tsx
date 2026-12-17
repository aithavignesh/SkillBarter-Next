"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { FaqItemDto } from "@skillbarter/shared";
import { sanitizeDisplayHtml } from "../../lib/cmsServer";
import { ChevronDown, Search } from "lucide-react";

const FALLBACK_FAQS: FaqItemDto[] = [
  {
    id: "fallback-1",
    question: "Do I need to pay to use SkillBarter?",
    answer: "No. SkillBarter is designed around peer-to-peer skill exchanges where members trade knowledge and time rather than paying cash fees.",
    category: "Exchanges",
    relatedLinks: [{ label: "Services & Products", href: "/services" }],
    order: 1,
    showOnHome: true,
    status: "PUBLISHED",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "fallback-2",
    question: "How do I create and verify my account?",
    answer: "Register with your email, phone number, and password, then verify your email address via the verification link or OTP flow.",
    category: "Account",
    relatedLinks: [{ label: "Create Account", href: "/register" }],
    order: 2,
    showOnHome: true,
    status: "PUBLISHED",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "fallback-3",
    question: "How do I report or block another member?",
    answer: "Use the reporting and blocking controls on profiles, messages, or inside the Safety Centre.",
    category: "Safety & Trust",
    relatedLinks: [{ label: "Safety Centre", href: "/safety" }],
    order: 3,
    showOnHome: false,
    status: "PUBLISHED",
    createdAt: "",
    updatedAt: "",
  },
];

export function FaqExplorerClient({ initialFaqs }: { initialFaqs: FaqItemDto[] }) {
  const sourceFaqs = initialFaqs.length > 0 ? initialFaqs : FALLBACK_FAQS;
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [openId, setOpenId] = useState<string | null>(sourceFaqs[0]?.id || null);

  const categories = useMemo(
    () => Array.from(new Set(sourceFaqs.map((f) => f.category))),
    [sourceFaqs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceFaqs.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) return false;
      if (!q) return true;
      return item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
    });
  }, [search, selectedCategory, sourceFaqs]);

  return (
    <section className="mx-auto max-w-5xl space-y-8 px-5 py-12 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search FAQs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions or keywords..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter FAQs by category">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
              selectedCategory === "all"
                ? "bg-[#d31d24] text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                selectedCategory === cat
                  ? "bg-[#d31d24] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-[#2b3442] dark:bg-[#171c26]">
          No questions matched your search.{" "}
          <Link href="/contact" className="font-semibold text-[#b71920] underline dark:text-[#ff858a]">
            Contact support directly
          </Link>
          .
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isOpen = openId === item.id;
            return (
              <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId((curr) => (curr === item.id ? null : item.id))}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#b71920] dark:text-[#ff858a]">
                      {item.category}
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-[#f2f5f8]">
                      {item.question}
                    </h2>
                  </div>
                  <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 py-4 dark:border-[#2b3442]">
                    <div
                      className="prose prose-sm max-w-none text-slate-600 dark:prose-invert dark:text-[#c3ccd7]"
                      dangerouslySetInnerHTML={{ __html: sanitizeDisplayHtml(item.answer) }}
                    />
                    {item.relatedLinks.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {item.relatedLinks.map((lnk) => (
                          <Link
                            key={lnk.href + lnk.label}
                            href={lnk.href}
                            className="inline-flex rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-[#b71920] hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#ff858a]"
                          >
                            {lnk.label} →
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#2b3442] dark:bg-[#171c26]">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#f2f5f8]">Still have questions?</h3>
          <p className="text-xs text-slate-500 dark:text-[#aab4c2]">Browse our Help Centre or send a direct enquiry to the SkillBarter team.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/support/support" className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#c3ccd7]">
            Help Centre
          </Link>
          <Link href="/contact" className="rounded-xl bg-[#d31d24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b71920]">
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  );
}
