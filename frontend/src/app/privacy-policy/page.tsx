import React from "react";
import type { Metadata } from "next";
import { fetchCmsPageServer } from "../../lib/cmsServer";
import { LegalPageView } from "../../components/cms/LegalPageView";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPageServer("privacy-policy");
  return {
    title: page?.seo?.title || page?.title || "Privacy Policy | SkillBarter",
    description:
      page?.seo?.description ||
      page?.summary ||
      "Privacy practices covering personal data, security, cookies, and member rights on SkillBarter.",
  };
}

export default async function PrivacyPolicyPage() {
  const page = await fetchCmsPageServer("privacy-policy");
  return (
    <LegalPageView
      page={page}
      fallbackTitle="Privacy Policy"
      fallbackSummary="How SkillBarter collects, uses, protects, and retains member and enquiry data."
      otherDocHref="/terms-of-service"
      otherDocLabel="Terms of Service"
    />
  );
}
