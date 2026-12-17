import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCmsPageServer, fetchCmsTestimonialsServer } from "../../lib/cmsServer";
import { DynamicCmsPageClient } from "../../components/cms/DynamicCmsPageClient";
import { TestimonialsShowcaseClient } from "../../features/cms/TestimonialsShowcaseClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("testimonials");
  return {
    title: page?.seo?.title || page?.title || "Testimonials & Reviews | SkillBarter",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Read authentic moderated member stories and testimonials on SkillBarter.",
  };
}

export default async function TestimonialsPage() {
  const [page, testimonials] = await Promise.all([
    fetchCmsPageServer("testimonials"),
    fetchCmsTestimonialsServer(false),
  ]);

  return (
    <Suspense fallback={<main className="p-12 text-center text-sm text-slate-500">Loading Testimonials...</main>}>
      <DynamicCmsPageClient
        slug="testimonials"
        initialPage={page}
        fallbackTitle="Testimonials & Member Stories"
        fallbackSubtitle="Authentic feedback from members who exchanged skills on SkillBarter."
      >
        <TestimonialsShowcaseClient initialTestimonials={testimonials} />
      </DynamicCmsPageClient>
    </Suspense>
  );
}
