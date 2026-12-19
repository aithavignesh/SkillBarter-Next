import { Suspense } from "react";
import type { Metadata } from "next";
import {
  fetchCmsBlogListServer,
  fetchCmsClientsServer,
  fetchCmsFaqsServer,
  fetchCmsPageServer,
  fetchCmsServicesServer,
  fetchCmsSiteServer,
  fetchCmsTestimonialsServer,
} from "../lib/cmsServer";
import { HomeLandingClient } from "../features/home/HomeLandingClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("home");
  return {
    title: page?.seo?.title || page?.title || "SkillBarter | Peer-to-Peer Skill Exchange",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Exchange skills, connect with people and learn together.",
  };
}

export default async function HomePage() {
  const [page, site, services, clients, testimonials, blogData, faqs] = await Promise.all([
    fetchCmsPageServer("home"),
    fetchCmsSiteServer(),
    fetchCmsServicesServer(),
    fetchCmsClientsServer(),
    fetchCmsTestimonialsServer(true),
    fetchCmsBlogListServer({ limit: 3 }),
    fetchCmsFaqsServer(true),
  ]);

  return (
    <Suspense fallback={<main className="min-h-[70vh] bg-[#f7f7f5] p-12 text-center text-sm text-slate-500">Loading SkillBarter...</main>}>
      <HomeLandingClient
        page={page}
        stats={site?.stats ?? { totalUsers: 0, totalExchanges: 0, completedExchanges: 0, totalSkills: 0 }}
        services={services}
        clients={clients}
        testimonials={testimonials}
        blogPosts={blogData?.items ?? []}
        faqs={faqs}
      />
    </Suspense>
  );
}
