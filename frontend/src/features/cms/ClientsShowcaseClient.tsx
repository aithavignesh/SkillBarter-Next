"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { ClientPartnerDto } from "@skillbarter/shared";
import { Building2, ExternalLink } from "lucide-react";

export function ClientsShowcaseClient({ initialClients }: { initialClients: ClientPartnerDto[] }) {
  const [filterType, setFilterType] = useState("all");

  const filtered = useMemo(() => {
    if (filterType === "all") return initialClients;
    return initialClients.filter((item) => item.entryType === filterType);
  }, [filterType, initialClients]);

  return (
    <section className="mx-auto max-w-7xl space-y-8 px-5 py-12 sm:px-8 lg:px-10">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter partnership type">
        {(
          [
            ["all", "All Partners & Clients"],
            ["client", "Clients"],
            ["partner", "Business Partners"],
            ["strategic_alliance", "Strategic Alliances"],
            ["technology_partner", "Technology Partners"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilterType(key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              filterType === key
                ? "bg-[#d31d24] text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-[#2b3442] dark:bg-[#171c26]">
          <Building2 className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-[#f2f5f8]">
            No published partnerships in this category yet
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-[#c3ccd7]">
            SkillBarter displays only verified and approved organizations published through the Admin CMS. Interested in collaborating with us?
          </p>
          <Link
            href="/contact?category=partnerships"
            className="mt-5 inline-flex rounded-xl bg-[#d31d24] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#b71920]"
          >
            Submit a Partnership Enquiry
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((partner) => (
            <article key={partner.id} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
              {partner.logoUrl && (
                <img src={partner.logoUrl} alt={`${partner.name} logo`} className="mb-4 h-12 w-auto object-contain self-start" />
              )}
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#b71920] dark:text-[#ff858a]">
                {partner.entryType.replace("_", " ")} · {partner.category}
              </span>
              <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-[#f2f5f8]">{partner.name}</h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-slate-600 dark:text-[#c3ccd7]">{partner.description}</p>
              {partner.collaborationDetails && (
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-[#10141c] dark:text-[#aab4c2]">
                  {partner.collaborationDetails}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-100 pt-3 text-xs dark:border-[#2b3442]">
                {partner.websiteUrl && (
                  <a href={partner.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#b71920] hover:underline dark:text-[#ff858a]">
                    Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {partner.caseStudyUrl && (
                  <a href={partner.caseStudyUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-700 underline dark:text-[#c3ccd7]">
                    Case Study
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
