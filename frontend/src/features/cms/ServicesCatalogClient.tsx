"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { ServiceItemDto } from "@skillbarter/shared";
import { ArrowRight, Check } from "lucide-react";

export function ServicesCatalogClient({ initialServices }: { initialServices: ServiceItemDto[] }) {
  const [typeFilter, setTypeFilter] = useState<"all" | "service" | "product">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const categories = useMemo(
    () => Array.from(new Set(initialServices.map((s) => s.category))),
    [initialServices]
  );

  const filtered = useMemo(
    () =>
      initialServices.filter((item) => {
        if (typeFilter !== "all" && item.itemType !== typeFilter) return false;
        if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
        return true;
      }),
    [categoryFilter, initialServices, typeFilter]
  );

  return (
    <section className="mx-auto max-w-7xl space-y-10 px-5 py-12 sm:px-8 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by offering type">
          {(["all", "service", "product"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold ${
                typeFilter === t
                  ? "bg-[#d31d24] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]"
              }`}
            >
              {t === "all" ? "All Offerings" : t === "service" ? "Services" : "Platform Products"}
            </button>
          ))}
        </div>

        {categories.length > 0 && (
          <select
            aria-label="Filter services by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-[#2b3442] dark:bg-[#171c26]">
          No published services match the selected filter.
        </div>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]"
              >
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="mb-5 h-48 w-full rounded-2xl object-cover"
                  />
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#b71920] dark:bg-[#2d1a1f] dark:text-[#ff858a]">
                    {item.category} · {item.itemType}
                  </span>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {item.pricingLabel}
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-[#f2f5f8]">{item.name}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-[#c3ccd7]">{item.description}</p>

                {item.features.length > 0 && (
                  <div className="mt-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Key Capabilities</h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-[#c3ccd7]">
                      {item.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {item.useCases.length > 0 && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-[#10141c] dark:text-[#aab4c2]">
                    <strong className="text-slate-800 dark:text-[#f2f5f8]">Typical Use Cases:</strong> {item.useCases.join(" · ")}
                  </div>
                )}

                <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-4 dark:border-[#2b3442]">
                  <Link
                    href={item.ctaHref || "/register"}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#d31d24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b71920]"
                  >
                    {item.ctaLabel || "Get Started"}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#c3ccd7]"
                  >
                    Make an Enquiry
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {/* Comparison Table */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Platform capabilities comparison"
            className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b71920] dark:border-[#2b3442] dark:bg-[#171c26]"
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-[#f2f5f8]">Platform Capabilities Comparison</h2>
            <table className="mt-4 w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase dark:border-[#2b3442]">
                  <th className="py-3 pr-4">Offering</th>
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Access / Pricing</th>
                  <th className="py-3">Best For</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2b3442]">
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-bold">{item.name}</td>
                    <td className="py-3 pr-4 text-slate-500">{item.category}</td>
                    <td className="py-3 pr-4 font-semibold text-emerald-700 dark:text-emerald-400">{item.pricingLabel}</td>
                    <td className="py-3 text-slate-600 dark:text-[#c3ccd7]">{item.comparisonHighlight || item.shortDescription}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
