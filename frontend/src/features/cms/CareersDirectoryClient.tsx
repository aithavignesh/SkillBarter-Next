"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { CareerDto } from "@skillbarter/shared";
import { ArrowRight, Briefcase, Calendar, MapPin, Search } from "lucide-react";

export function CareersDirectoryClient({ initialCareers }: { initialCareers: CareerDto[] }) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialCareers.filter((job) => {
      if (typeFilter !== "all" && job.employmentType !== typeFilter) return false;
      if (!q) return true;
      return [job.title, job.department, job.location, job.summary].join(" ").toLowerCase().includes(q);
    });
  }, [initialCareers, search, typeFilter]);

  return (
    <section className="mx-auto max-w-7xl space-y-8 px-5 py-12 sm:px-8 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search open positions"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search role, department, or location..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by employment type">
          {(
            [
              ["all", "All Roles"],
              ["full_time", "Full-Time"],
              ["internship", "Internships"],
              ["part_time", "Part-Time"],
              ["contract", "Contract"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTypeFilter(key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                typeFilter === key
                  ? "bg-[#d31d24] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-[#2b3442] dark:bg-[#171c26]">
          <h2 className="text-lg font-bold text-slate-900 dark:text-[#f2f5f8]">No open vacancies matching this filter right now</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-[#c3ccd7]">
            HR administrators publish new roles and internships directly via the Admin CMS. Feel free to introduce yourself through our{" "}
            <Link href="/contact" className="font-semibold text-[#b71920] underline dark:text-[#ff858a]">Contact page</Link>.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((job) => (
            <article key={job.id} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#b71920] dark:bg-[#2d1a1f] dark:text-[#ff858a]">
                  {job.department} · {job.employmentType.replace("_", " ")}
                </span>
                {job.isInternship && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-700">
                    Internship
                  </span>
                )}
              </div>

              <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-[#f2f5f8]">
                <Link href={`/careers/${job.slug}`} className="hover:text-[#d31d24]">{job.title}</Link>
              </h2>

              <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-[#aab4c2]">
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {job.location}</span>
                <span className="inline-flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" /> {job.experienceLevel || "Open"}</span>
                {job.applicationDeadline && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Apply by {new Date(job.applicationDeadline).toLocaleDateString()}
                  </span>
                )}
              </div>

              <p className="mt-3 flex-1 text-sm leading-6 text-slate-600 dark:text-[#c3ccd7]">{job.summary}</p>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-[#2b3442]">
                <span className="text-xs font-semibold text-slate-500">{job.salaryRange || "Competitive"}</span>
                <Link
                  href={`/careers/${job.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#d31d24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b71920]"
                >
                  View &amp; Apply <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
