import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCmsPageServer } from "../../lib/cmsServer";
import { DynamicCmsPageClient } from "../../components/cms/DynamicCmsPageClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("about");
  return {
    title: page?.seo?.title || page?.title || "About SkillBarter",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Empowering equitable knowledge exchange through true peer collaboration.",
  };
}

export default async function AboutPage() {
  const page = await fetchCmsPageServer("about");

  return (
    <Suspense fallback={<main className="p-12 text-center text-sm text-slate-500">Loading About SkillBarter...</main>}>
      <DynamicCmsPageClient
        slug="about"
        initialPage={page}
        fallbackTitle="About SkillBarter"
        fallbackSubtitle="Empowering equitable knowledge exchange through true peer collaboration."
      />
    </Suspense>
  );
}
