import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { fetchCmsPageServer } from "../../lib/cmsServer";
import { DynamicCmsPageClient } from "../../components/cms/DynamicCmsPageClient";

// Compatibility layer for deep links that existed in the legacy React Router app.
// Redirect only to real Next.js destinations; unported workflows must not appear as
// separate pages until their data and actions are implemented.
const sectionTargets: Record<string, string> = {
  home: "/dashboard",
  learning: "/skills",
  workshops: "/workshops/workshops",
  requests: "/exchanges",
  membership: "/monetization",
  support: "/support/support",
  activity: "/notifications",
  discover: "/discover",
  matches: "/matches",
  notifications: "/notifications",
  trust: "/trust",
};

const screenTargets: Record<string, string> = {
  dashboard: "/dashboard",
  "edit-profile": "/profile/edit",
  "public-profile": "/profile",
  skills: "/skills",
  "add-skill": "/skills?action=add&type=offered",
  "learning-goals": "/skills?type=wanted",
  "teaching-skills": "/skills?type=offered",
  search: "/discover",
  "advanced-search": "/discover",
  recommended: "/matches",
  "ai-matching": "/matches",
  "match-details": "/matches",
  "send-request": "/matches",
  "incoming-requests": "/exchanges?view=incoming",
  "sent-requests": "/exchanges?view=sent",
  "request-details": "/exchanges",
  "active-exchange": "/exchanges?status=ACTIVE",
  "exchange-history": "/exchanges?status=COMPLETED",
  "exchange-rating": "/exchanges?status=COMPLETED",
  schedule: "/exchanges/calendar",
  calendar: "/exchanges/calendar",
  notifications: "/notifications",
  "notification-settings": "/notifications?view=settings",
  "chat-details": "/messages",
  "create-post": "/community?action=create",
  "post-details": "/community",
  groups: "/community",
  "group-details": "/community",
  workshops: "/workshops/workshops",
  "create-workshop": "/workshops/create-workshop",
  "workshop-details": "/workshops/workshops",
  "my-workshops": "/workshops/my-workshops",
  credits: "/monetization",
  premium: "/monetization",
  verification: "/trust",
  support: "/support/support",
  faq: "/support/faq",
  privacy: "/settings",
  "account-settings": "/settings",
  activity: "/notifications",
};

const screenIdTargets: Record<string, (id: string) => string> = {
  "public-profile": (id) => `/profile/${encodeURIComponent(id)}`,
  "request-details": (id) => `/exchanges/${encodeURIComponent(id)}`,
  "active-exchange": (id) => `/exchanges/${encodeURIComponent(id)}`,
  "exchange-rating": (id) => `/exchanges/${encodeURIComponent(id)}?review=1`,
  "chat-details": (id) => `/messages/${encodeURIComponent(id)}`,
  "workshop-details": (id) => `/workshops/workshop-details?post=${encodeURIComponent(id)}`,
  "post-details": (id) => `/community/posts/${encodeURIComponent(id)}`,
  "match-details": (id) => `/matches/${encodeURIComponent(id)}`,
};

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ legacy: string[] }>;
  searchParams: Promise<{ preview?: string }>;
}): Promise<Metadata> {
  const { legacy } = await params;
  const resolvedSearch = await searchParams;
  const [section, slug, resourceId] = legacy;

  if (section === "screens") {
    if (slug && resourceId && screenIdTargets[slug]) {
      return { title: "SkillBarter" };
    }
    const target = slug ? screenTargets[slug] : "/screens";
    if (!target) notFound();
    return { title: "SkillBarter" };
  }

  if (!section) notFound();
  if (sectionTargets[section]) {
    return { title: "SkillBarter" };
  }

  if (legacy.length === 1) {
    if (resolvedSearch?.preview === "true") {
      return {
        title: "Page Preview | SkillBarter",
        robots: { index: false, follow: false },
      };
    }
    const customPage = await fetchCmsPageServer(section);
    if (!customPage) {
      notFound();
    }
    return {
      title: customPage.seo?.title || `${customPage.title} | SkillBarter`,
      description: customPage.seo?.description || customPage.summary || undefined,
      ...(customPage.seo?.noIndex ? { robots: { index: false, follow: false } } : {}),
    };
  }

  notFound();
}

export default async function LegacyRoute({
  params,
  searchParams,
}: {
  params: Promise<{ legacy: string[] }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { legacy } = await params;
  const resolvedSearch = await searchParams;
  const [section, slug, resourceId] = legacy;

  if (section === "screens") {
    if (slug && resourceId) {
      const buildTarget = screenIdTargets[slug];
      if (buildTarget) redirect(buildTarget(resourceId));
    }

    const target = slug ? screenTargets[slug] : "/screens";
    if (!target) notFound();
    redirect(target);
  }

  if (!section) notFound();
  const target = sectionTargets[section];
  if (target) redirect(target);

  if (legacy.length === 1) {
    const customPage = await fetchCmsPageServer(section);
    if (customPage || resolvedSearch?.preview === "true") {
      return (
        <Suspense fallback={<main className="p-12 text-center text-sm text-slate-500">Loading page...</main>}>
          <DynamicCmsPageClient
            slug={section}
            initialPage={customPage}
            fallbackTitle={customPage?.title || "Page Preview"}
            fallbackSubtitle={customPage?.summary || "Checking published page content..."}
          />
        </Suspense>
      );
    }
  }

  notFound();
}
