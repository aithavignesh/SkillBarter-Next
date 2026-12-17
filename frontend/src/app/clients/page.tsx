import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCmsClientsServer, fetchCmsPageServer } from "../../lib/cmsServer";
import { DynamicCmsPageClient } from "../../components/cms/DynamicCmsPageClient";
import { ClientsShowcaseClient } from "../../features/cms/ClientsShowcaseClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("clients");
  return {
    title: page?.seo?.title || page?.title || "Clients & Partners | SkillBarter",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Approved clients, strategic alliances, and technology partners collaborating with SkillBarter.",
  };
}

export default async function ClientsPage() {
  const [page, clients] = await Promise.all([
    fetchCmsPageServer("clients"),
    fetchCmsClientsServer(),
  ]);

  return (
    <Suspense fallback={<main className="p-12 text-center text-sm text-slate-500">Loading Clients &amp; Partners...</main>}>
      <DynamicCmsPageClient
        slug="clients"
        initialPage={page}
        fallbackTitle="Our Clients & Partners"
        fallbackSubtitle="Verified clients, ecosystem alliances, and technology partners."
      >
        <ClientsShowcaseClient initialClients={clients} />
      </DynamicCmsPageClient>
    </Suspense>
  );
}
