import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCmsFaqsServer, fetchCmsPageServer } from "../../lib/cmsServer";
import { DynamicCmsPageClient } from "../../components/cms/DynamicCmsPageClient";
import { FaqExplorerClient } from "../../features/cms/FaqExplorerClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("faq");
  return {
    title: page?.seo?.title || page?.title || "Frequently Asked Questions | SkillBarter",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Answers to common questions about accounts, skill exchanges, scheduling, and safety.",
  };
}

export default async function FaqPage() {
  const [page, faqs] = await Promise.all([
    fetchCmsPageServer("faq"),
    fetchCmsFaqsServer(false),
  ]);

  return (
    <Suspense fallback={<main className="p-12 text-center text-sm text-slate-500">Loading FAQs...</main>}>
      <DynamicCmsPageClient
        slug="faq"
        initialPage={page}
        fallbackTitle="Frequently Asked Questions"
        fallbackSubtitle="Search by keyword or filter by category to learn how SkillBarter works."
      >
        <FaqExplorerClient initialFaqs={faqs} />
      </DynamicCmsPageClient>
    </Suspense>
  );
}
