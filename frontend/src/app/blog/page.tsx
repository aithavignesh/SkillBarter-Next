import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCmsBlogListServer, fetchCmsPageServer } from "../../lib/cmsServer";
import { DynamicCmsPageClient } from "../../components/cms/DynamicCmsPageClient";
import { BlogCatalogClient } from "../../features/cms/BlogCatalogClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("blog");
  return {
    title: page?.seo?.title || page?.title || "Blog & Insights | SkillBarter",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Guides, community stories, and product engineering updates from SkillBarter.",
  };
}

export default async function BlogPage() {
  const [page, blogData] = await Promise.all([
    fetchCmsPageServer("blog"),
    fetchCmsBlogListServer({ limit: 9 }),
  ]);

  return (
    <Suspense fallback={<main className="p-12 text-center text-sm text-slate-500">Loading articles...</main>}>
      <DynamicCmsPageClient
        slug="blog"
        initialPage={page}
        fallbackTitle="Blog & Insights"
        fallbackSubtitle="Practical guides and stories on peer-to-peer skill exchange."
      >
        <BlogCatalogClient
          initialPosts={blogData?.items ?? []}
          initialCategories={blogData?.categories ?? []}
        />
      </DynamicCmsPageClient>
    </Suspense>
  );
}
