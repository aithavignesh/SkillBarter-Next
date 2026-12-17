import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCmsPageServer, fetchCmsServicesServer } from "../../lib/cmsServer";
import { DynamicCmsPageClient } from "../../components/cms/DynamicCmsPageClient";
import { ServicesCatalogClient } from "../../features/cms/ServicesCatalogClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("services");
  return {
    title: page?.seo?.title || page?.title || "Services & Products | SkillBarter",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Explore SkillBarter's peer-to-peer exchange workflows, matching capabilities, and partner offerings.",
  };
}

export default async function ServicesPage() {
  const [page, services] = await Promise.all([
    fetchCmsPageServer("services"),
    fetchCmsServicesServer(),
  ]);

  return (
    <Suspense fallback={<main className="p-12 text-center text-sm text-slate-500">Loading services...</main>}>
      <DynamicCmsPageClient
        slug="services"
        initialPage={page}
        fallbackTitle="Services & Platform Solutions"
        fallbackSubtitle="Purpose-built workflows for peer-to-peer skill bartering, discovery, and learning partnerships."
      >
        <ServicesCatalogClient initialServices={services} />
      </DynamicCmsPageClient>
    </Suspense>
  );
}
