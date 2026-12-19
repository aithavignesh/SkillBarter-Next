import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCmsCareersServer, fetchCmsPageServer } from "../../lib/cmsServer";
import { DynamicCmsPageClient } from "../../components/cms/DynamicCmsPageClient";
import { CareersDirectoryClient } from "../../features/cms/CareersDirectoryClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("careers");
  return {
    title: page?.seo?.title || page?.title || "Careers & Internships | SkillBarter",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Join SkillBarter to build equitable peer-to-peer learning tools and communities.",
  };
}

export default async function CareersPage() {
  const [page, careers] = await Promise.all([
    fetchCmsPageServer("careers"),
    fetchCmsCareersServer(),
  ]);

  return (
    <Suspense fallback={<main className="p-12 text-center text-sm text-slate-500">Loading Careers...</main>}>
      <DynamicCmsPageClient
        slug="careers"
        initialPage={page}
        fallbackTitle="Careers at SkillBarter"
        fallbackSubtitle="Explore open roles and internships across engineering, design, and community trust."
      >
        <CareersDirectoryClient initialCareers={careers} />
      </DynamicCmsPageClient>
    </Suspense>
  );
}
