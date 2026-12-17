import React from "react";
import type { Metadata } from "next";
import { fetchCmsFaqsServer } from "../../../lib/cmsServer";
import { FaqExplorerClient } from "../../../features/cms/FaqExplorerClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Help & FAQ | SkillBarter",
  description: "Answers about accounts, skill exchanges, scheduling and community safety.",
};

export default async function SupportFaqPage() {
  const faqs = await fetchCmsFaqsServer(false);
  return (
    <main className="min-h-screen bg-[#f7f7f5] text-[#17233b] dark:bg-[#10141c] dark:text-[#f2f5f8]">
      <section className="border-b border-slate-200 bg-white py-12 dark:border-[#2b3442] dark:bg-[#171c26]">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b71920] dark:text-[#ff858a]">Help Centre</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Frequently asked questions</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-[#c3ccd7]">
            Answers about accounts, skill exchanges, scheduling and community safety — managed dynamically via the SkillBarter CMS.
          </p>
        </div>
      </section>
      <FaqExplorerClient initialFaqs={faqs} />
    </main>
  );
}
