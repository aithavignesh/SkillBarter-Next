import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCmsBlogPostServer } from "../../../lib/cmsServer";
import { BlogArticleClient } from "../../../features/cms/BlogArticleClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchCmsBlogPostServer(slug);
  if (!data?.post) {
    return { title: "Article | SkillBarter Blog" };
  }
  return {
    title: data.post.seo?.title || `${data.post.title} | SkillBarter Blog`,
    description: data.post.seo?.description || data.post.excerpt,
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await fetchCmsBlogPostServer(slug);

  return (
    <Suspense fallback={<main className="p-12 text-center text-sm text-slate-500">Loading article...</main>}>
      <BlogArticleClient
        slug={slug}
        initialPost={data?.post ?? null}
        initialRelated={data?.related ?? []}
      />
    </Suspense>
  );
}
