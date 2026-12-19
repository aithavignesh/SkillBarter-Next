import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCmsPageServer, fetchCmsSiteServer } from "../../lib/cmsServer";
import { DynamicCmsPageClient } from "../../components/cms/DynamicCmsPageClient";
import { ContactEnquiryClient } from "../../features/cms/ContactEnquiryClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("contact");
  return {
    title: page?.seo?.title || page?.title || "Contact Us | SkillBarter",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Contact SkillBarter support, partnerships, or operations teams.",
  };
}

export default async function ContactPage() {
  const [page, site] = await Promise.all([
    fetchCmsPageServer("contact"),
    fetchCmsSiteServer(),
  ]);

  return (
    <Suspense fallback={<main className="p-12 text-center text-sm text-slate-500">Loading Contact Us...</main>}>
      <DynamicCmsPageClient
        slug="contact"
        initialPage={page}
        fallbackTitle="Contact Us"
        fallbackSubtitle="Reach out to SkillBarter support, partnerships, press, or legal operations."
      >
        <ContactEnquiryClient contactMeta={site?.contact ?? {}} />
      </DynamicCmsPageClient>
    </Suspense>
  );
}
