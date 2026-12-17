import type { MetadataRoute } from "next";
import { fetchCmsSitemapSlugsServer } from "../lib/cmsServer";

export const dynamic = "force-dynamic";

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://skillbarter-next.vercel.app").replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPublicPaths = [
    "/",
    "/about",
    "/services",
    "/blog",
    "/careers",
    "/contact",
    "/clients",
    "/testimonials",
    "/faq",
    "/privacy-policy",
    "/terms-of-service",
    "/discover",
    "/support/support",
    "/support/faq",
  ];

  const entries: MetadataRoute.Sitemap = staticPublicPaths.map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: p === "/" || p === "/blog" ? "daily" : "weekly",
    priority: p === "/" ? 1 : 0.8,
  }));

  const cmsData = await fetchCmsSitemapSlugsServer();
  if (cmsData) {
    for (const page of cmsData.pages) {
      const target = page.slug === "home" ? "/" : `/${page.slug}`;
      if (!staticPublicPaths.includes(target)) {
        entries.push({
          url: `${SITE_URL}${target}`,
          lastModified: page.updatedAt ? new Date(page.updatedAt) : undefined,
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
    }
    for (const post of cmsData.posts) {
      entries.push({
        url: `${SITE_URL}/blog/${post.slug}`,
        lastModified: post.updatedAt ? new Date(post.updatedAt) : undefined,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
