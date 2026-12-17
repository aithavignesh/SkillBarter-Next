import type {
  BlogCategoryDto,
  BlogPostDto,
  CareerDto,
  ClientPartnerDto,
  CmsPageDto,
  FaqItemDto,
  ServiceItemDto,
  TestimonialDto,
} from "@skillbarter/shared";

const SERVER_API_BASE = process.env.BACKEND_API_URL
  ? `${process.env.BACKEND_API_URL.replace(/\/+$/, "")}/api/v1`
  : process.env.PUBLIC_API_URL ||
    (process.env.NEXT_PUBLIC_API_URL?.startsWith("http") ? process.env.NEXT_PUBLIC_API_URL : undefined) ||
    "http://localhost:4000/api/v1";

async function serverCmsFetch<T>(endpoint: string): Promise<T | null> {
  try {
    const res = await fetch(`${SERVER_API_BASE}${endpoint}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as { success?: boolean; data?: T };
    return payload?.success && payload.data ? payload.data : null;
  } catch {
    return null;
  }
}

export async function fetchCmsPageServer(slug: string): Promise<CmsPageDto | null> {
  const data = await serverCmsFetch<{ page: CmsPageDto }>(`/cms/pages/${encodeURIComponent(slug)}`);
  return data?.page ?? null;
}

export async function fetchCmsSiteServer() {
  return serverCmsFetch<{
    navPages: Array<{ slug: string; title: string; pageType: string; href: string }>;
    contact: Record<string, string>;
    stats: { totalUsers: number; totalExchanges: number; completedExchanges: number; totalSkills: number };
  }>("/cms/site");
}

export async function fetchCmsBlogListServer(params: { search?: string; category?: string; page?: number; limit?: number } = {}) {
  const sp = new URLSearchParams();
  if (params.search) sp.set("search", params.search);
  if (params.category) sp.set("category", params.category);
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  return serverCmsFetch<{ items: BlogPostDto[]; categories: BlogCategoryDto[] }>(`/cms/blog?${sp.toString()}`);
}

export async function fetchCmsBlogPostServer(slug: string) {
  return serverCmsFetch<{ post: BlogPostDto; related: BlogPostDto[] }>(`/cms/blog/${encodeURIComponent(slug)}`);
}

export async function fetchCmsServicesServer() {
  const data = await serverCmsFetch<{ items: ServiceItemDto[] }>("/cms/services");
  return data?.items ?? [];
}

export async function fetchCmsCareersServer() {
  const data = await serverCmsFetch<{ items: CareerDto[] }>("/cms/careers");
  return data?.items ?? [];
}

export async function fetchCmsCareerServer(slug: string) {
  const data = await serverCmsFetch<{ career: CareerDto }>(`/cms/careers/${encodeURIComponent(slug)}`);
  return data?.career ?? null;
}

export async function fetchCmsClientsServer() {
  const data = await serverCmsFetch<{ items: ClientPartnerDto[] }>("/cms/clients");
  return data?.items ?? [];
}

export async function fetchCmsTestimonialsServer(homepageOnly = false) {
  const data = await serverCmsFetch<{ items: TestimonialDto[] }>(
    `/cms/testimonials${homepageOnly ? "?homepage=true" : ""}`
  );
  return data?.items ?? [];
}

export async function fetchCmsFaqsServer(homepageOnly = false) {
  const data = await serverCmsFetch<{ items: FaqItemDto[] }>(
    `/cms/faqs${homepageOnly ? "?homepage=true" : ""}`
  );
  return data?.items ?? [];
}

export async function fetchCmsSitemapSlugsServer() {
  return serverCmsFetch<{
    pages: Array<{ slug: string; updatedAt?: string }>;
    posts: Array<{ slug: string; updatedAt?: string }>;
  }>("/cms/sitemap");
}

// Client + server defensive HTML sanitizer before rendering CMS rich text.
export function sanitizeDisplayHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<(script|style|iframe|object|embed|form|svg|math|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form|svg|math|noscript)\b[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "");
}
