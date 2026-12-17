import React from "react";
import type { Metadata } from "next";
import { fetchCmsPageServer } from "../../lib/cmsServer";
import { LegalPageView } from "../../components/cms/LegalPageView";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("terms-of-service");
  return {
    title: page?.seo?.title || page?.title || "Terms of Service | SkillBarter",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Terms governing SkillBarter accounts, skill exchanges, intellectual property, and moderation.",
  };
}

export default async function TermsOfServicePage() {
  const page = await fetchCmsPageServer("terms-of-service");
  return (
    <LegalPageView
      page={page}
      fallbackTitle="Terms of Service"
      fallbackSummary="Platform usage rules, member responsibilities, intellectual property, suspension, and liability terms."
      otherDocHref="/privacy-policy"
      otherDocLabel="Privacy Policy"
    />
  );
}
