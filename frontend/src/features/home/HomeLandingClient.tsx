"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type {
  BlogPostDto,
  ClientPartnerDto,
  CmsPageDto,
  CmsSection,
  FaqItemDto,
  ServiceItemDto,
  TestimonialDto,
} from "@skillbarter/shared";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import { SpotlightNavigation } from "../../components/SpotlightNavigation";
import { CmsBlockRenderer } from "../../components/cms/CmsBlockRenderer";
import {
  ArrowRight,
  ChevronDown,
  Star,
  Users,
} from "lucide-react";

interface HomeLandingProps {
  page: CmsPageDto | null;
  stats: { totalUsers: number; totalExchanges: number; completedExchanges: number; totalSkills: number };
  services: ServiceItemDto[];
  clients: ClientPartnerDto[];
  testimonials: TestimonialDto[];
  blogPosts: BlogPostDto[];
  faqs: FaqItemDto[];
}

const MeetingPointVisual: React.FC<{ leftLabel: string; rightLabel: string }> = ({ leftLabel, rightLabel }) => (
  <div className="relative mx-auto flex min-h-[390px] w-full max-w-[560px] flex-col items-center gap-3 px-2 text-center lg:mt-[-4px] lg:block lg:h-[390px]">
    <div className="relative text-[10px] font-bold uppercase tracking-[0.2em] text-[#556277] dark:text-[#aab4c2] lg:absolute lg:left-1/2 lg:top-0 lg:h-8 lg:-translate-x-1/2">
      Two skills, one exchange
    </div>

    <div className="order-1 relative flex h-[112px] w-full max-w-[290px] shrink-0 flex-col items-center justify-center rounded-[32px] border border-[rgba(126,143,151,.42)] bg-[rgba(181,193,195,.18)] dark:border-[#43516a] dark:bg-[#202936]/90 lg:absolute lg:left-0 lg:top-12 lg:order-none lg:h-[270px] lg:w-[58%] lg:max-w-none lg:rounded-full lg:pr-20">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#556277] dark:text-[#aab4c2]">You teach</p>
      <p className="mt-3 text-[clamp(1rem,1.7vw,1.25rem)] font-semibold tracking-[-0.03em] text-[#17233b] dark:text-[#f2f5f8]">
        {leftLabel}
      </p>
      <span className="mt-3 h-px w-12 bg-[rgba(126,143,151,.42)] dark:bg-[#43516a] lg:mt-4" />
    </div>

    <div className="order-3 relative flex h-[112px] w-full max-w-[290px] shrink-0 flex-col items-center justify-center rounded-[32px] border border-[rgba(201,135,125,.4)] bg-[rgba(218,170,160,.22)] dark:border-[#60404a] dark:bg-[#2b2026]/90 lg:absolute lg:right-0 lg:top-12 lg:order-none lg:h-[270px] lg:w-[58%] lg:max-w-none lg:rounded-full lg:pl-20">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#556277] dark:text-[#aab4c2]">You learn</p>
      <p className="mt-3 text-[clamp(1rem,1.7vw,1.25rem)] font-semibold tracking-[-0.03em] text-[#17233b] dark:text-[#f2f5f8]">
        {rightLabel}
      </p>
      <span className="mt-3 h-px w-12 bg-[rgba(201,135,125,.4)] dark:bg-[#60404a] lg:mt-4" />
    </div>

    <div className="order-2 relative z-10 flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-full border-[6px] border-[#f7f7f5] bg-[#17233b] text-white shadow-[0_8px_20px_rgba(23,35,59,.12)] ring-1 ring-[#17233b]/10 dark:border-[#10141c] dark:bg-[#344054] lg:absolute lg:left-1/2 lg:top-[145px] lg:order-none lg:h-[100px] lg:w-[100px] lg:-translate-x-1/2 lg:border-[7px]">
      <Users aria-hidden="true" className="h-5 w-5 text-[#f7f7f5]" />
      <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em]">Match</span>
    </div>

    <div className="order-4 relative flex items-center gap-3 pb-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#556277] dark:text-[#aab4c2] lg:absolute lg:bottom-3 lg:left-1/2 lg:order-none lg:-translate-x-1/2">
      <span className="h-px w-8 bg-[#17233b]/20 dark:bg-white/20" />
      <span>Learn together</span>
      <span className="h-px w-8 bg-[#d31d24]/30" />
    </div>
  </div>
);

export function HomeLandingClient({
  page,
  stats,
  services,
  clients,
  testimonials,
  blogPosts,
  faqs,
}: HomeLandingProps) {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const isPreview = searchParams.get("preview") === "true";
  const [activePage, setActivePage] = useState<CmsPageDto | null>(page);
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  useEffect(() => {
    setActivePage(page);
  }, [page]);

  useEffect(() => {
    let active = true;
    if (isPreview || !page) {
      api.cms
        .page("home", isPreview)
        .then((res) => {
          if (active && res.page) setActivePage(res.page);
        })
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, [isPreview, page]);

  const visibleSections: CmsSection[] = (activePage?.sections || [])
    .filter((s) => s.visible !== false)
    .sort((a, b) => a.order - b.order);

  const heroSection: CmsSection = visibleSections.find((s) => s.type === "hero") || {
    id: "fallback-hero",
    type: "hero",
    badge: "Your skills · Your community · Your currency",
    title: "Teach what you know.\nLearn what you need.",
    subtitle: "Exchange knowledge, collaborate across coding, design, and languages, and grow through reciprocal 1:1 sessions.",
    body: "",
    visible: true,
    order: 0,
    mediaUrl: "",
    mediaAlt: "",
    videoUrl: "",
    backgroundStyle: "light",
    ctaPrimary: { label: "Start Exchanging", href: "/register" },
    ctaSecondary: { label: "How It Works", href: "/about" },
    items: [],
    metadata: { leftLabel: "Web Development", rightLabel: "UI/UX Design" },
  };

  const renderSection = (section: CmsSection) => {
    if (section.type === "hero") {
      return (
        <section key={section.id} className="border-b border-[#dedfdd] bg-white pb-14 pt-8 dark:border-[#2b3442] dark:bg-[#171c26] sm:pb-16 lg:pb-20 lg:pt-12">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_0.96fr] lg:gap-10 lg:px-10">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b71920] dark:text-[#ff858a]">
                {section.badge || "Your skills · Your community · Your currency"}
              </p>
              <h1 className="mt-4 max-w-[14ch] whitespace-pre-line text-[clamp(2.45rem,5.2vw,4.6rem)] font-bold leading-[0.98] tracking-[-0.045em] text-[#17233b] dark:text-[#f2f5f8]">
                {section.title}
              </h1>
              {section.subtitle && (
                <p className="mt-5 max-w-[46ch] text-base leading-7 text-[#556277] dark:text-[#c3ccd7]">
                  {section.subtitle}
                </p>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {user ? (
                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#b71920] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#98151b]"
                  >
                    Open Dashboard
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      href={section.ctaPrimary?.href || "/register"}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#b71920] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#98151b]"
                    >
                      {section.ctaPrimary?.label || "Start Exchanging"}
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </Link>
                    <Link
                      href={section.ctaSecondary?.href || "/login"}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 px-6 py-3 text-sm font-semibold text-[#17233b] hover:bg-slate-50 dark:border-[#354050] dark:text-[#edf2f7] dark:hover:bg-[#202733]"
                    >
                      {section.ctaSecondary?.label || "Sign In"}
                    </Link>
                  </>
                )}
              </div>
            </div>

            {section.mediaUrl ? (
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-[#2b3442]">
                <img src={section.mediaUrl} alt={section.mediaAlt || section.title} className="h-[360px] w-full object-cover" />
              </div>
            ) : (
              <MeetingPointVisual
                leftLabel={section.metadata?.leftLabel || "Web Development"}
                rightLabel={section.metadata?.rightLabel || "UI/UX Design"}
              />
            )}
          </div>
        </section>
      );
    }

    if (section.id === "home-services" && services.length > 0) {
      return (
        <section key={section.id} className="border-b border-[#dedfdd] bg-[#f7f7f5] py-14 dark:border-[#2b3442] dark:bg-[#10141c]">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b71920] dark:text-[#ff858a]">{section.badge || "Services & Solutions"}</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
              </div>
              <Link href="/services" className="text-xs font-bold text-[#b71920] hover:underline dark:text-[#ff858a]">
                Explore all services →
              </Link>
            </div>
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {services.slice(0, 4).map((svc) => (
                <article key={svc.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#b71920] dark:text-[#ff858a]">{svc.category}</span>
                  <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-[#f2f5f8]">{svc.name}</h3>
                  <p className="mt-2 flex-1 text-xs leading-5 text-slate-600 dark:text-[#c3ccd7]">{svc.shortDescription}</p>
                  <p className="mt-4 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">{svc.pricingLabel}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (section.id === "home-clients") {
      return (
        <section key={section.id} className="border-b border-[#dedfdd] bg-white py-14 dark:border-[#2b3442] dark:bg-[#171c26]">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b71920] dark:text-[#ff858a]">{section.badge || "Clients & Partners"}</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
              </div>
              <Link href="/clients" className="text-xs font-bold text-[#b71920] hover:underline dark:text-[#ff858a]">
                View Partners &amp; Alliances →
              </Link>
            </div>
            {clients.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600 dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#c3ccd7]">
                Approved organizational partners and ecosystem alliances managed through the Admin CMS will appear here automatically.{" "}
                <Link href="/contact?category=partnerships" className="font-semibold text-[#b71920] underline dark:text-[#ff858a]">
                  Inquire about partnerships
                </Link>
                .
              </div>
            ) : (
              <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {clients.slice(0, 4).map((partner) => (
                  <div key={partner.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-[#2b3442] dark:bg-[#10141c]">
                    {partner.logoUrl && (
                      <img src={partner.logoUrl} alt={`${partner.name} logo`} className="mb-3 h-10 w-auto object-contain" />
                    )}
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{partner.entryType.replace("_", " ")}</p>
                    <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-[#f2f5f8]">{partner.name}</h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-[#c3ccd7]">{partner.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (section.type === "testimonials") {
      return (
        <section key={section.id} className="border-b border-[#dedfdd] bg-[#f7f7f5] py-14 dark:border-[#2b3442] dark:bg-[#10141c]">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b71920] dark:text-[#ff858a]">{section.badge || "Testimonials"}</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
              </div>
              <Link href="/testimonials" className="text-xs font-bold text-[#b71920] hover:underline dark:text-[#ff858a]">
                View &amp; Share Stories →
              </Link>
            </div>
            {testimonials.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]">
                We publish only authentic member reviews approved through our moderation queue.{" "}
                <Link href="/testimonials" className="font-semibold text-[#b71920] underline dark:text-[#ff858a]">
                  Share your exchange experience
                </Link>
                .
              </div>
            ) : (
              <div className="mt-7 grid gap-4 md:grid-cols-3">
                {testimonials.slice(0, 3).map((t) => (
                  <blockquote key={t.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
                    <div className="flex items-center gap-1 text-amber-500" role="img" aria-label={`${t.rating} out of 5 stars`}>
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-[#edf2f7]">&ldquo;{t.quote}&rdquo;</p>
                    <footer className="mt-4 text-xs font-bold text-slate-900 dark:text-[#f2f5f8]">
                      {t.authorName} · <span className="font-normal text-slate-500">{t.authorRole}</span>
                    </footer>
                  </blockquote>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (section.id === "home-blog") {
      return (
        <section key={section.id} className="border-b border-[#dedfdd] bg-white py-14 dark:border-[#2b3442] dark:bg-[#171c26]">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b71920] dark:text-[#ff858a]">{section.badge || "Latest Blog"}</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
              </div>
              <Link href="/blog" className="text-xs font-bold text-[#b71920] hover:underline dark:text-[#ff858a]">
                Read all insights →
              </Link>
            </div>
            {blogPosts.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">Articles published in the Blog CMS will appear here automatically.</p>
            ) : (
              <div className="mt-7 grid gap-5 md:grid-cols-3">
                {blogPosts.slice(0, 3).map((post) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-5 transition hover:border-[#d31d24] dark:border-[#2b3442] dark:bg-[#10141c]"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#b71920] dark:text-[#ff858a]">
                      {post.categoryName} · {post.readingTimeMinutes} min read
                    </span>
                    <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:text-[#b71920] dark:text-[#f2f5f8]">
                      {post.title}
                    </h3>
                    <p className="mt-2 flex-1 text-xs leading-5 text-slate-600 dark:text-[#c3ccd7]">{post.excerpt}</p>
                    <span className="mt-4 text-xs font-semibold text-[#b71920] dark:text-[#ff858a]">Read article →</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (section.type === "faq") {
      return (
        <section key={section.id} id="faq" className="border-b border-[#dedfdd] bg-[#f7f7f5] py-14 dark:border-[#2b3442] dark:bg-[#10141c]">
          <div className="mx-auto max-w-4xl px-5 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b71920] dark:text-[#ff858a]">{section.badge || "FAQs"}</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
              </div>
              <Link href="/faq" className="text-xs font-bold text-[#b71920] hover:underline dark:text-[#ff858a]">
                Browse full FAQ library →
              </Link>
            </div>
            <div className="mt-6 space-y-3">
              {faqs.map((faq) => {
                const isOpen = openFaq === faq.id;
                return (
                  <div key={faq.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#2b3442] dark:bg-[#171c26]">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq((curr) => (curr === faq.id ? null : faq.id))}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 dark:text-[#f2f5f8]"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 px-5 py-4 text-sm leading-6 text-slate-600 dark:border-[#2b3442] dark:text-[#c3ccd7]">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    const spotlightMap: Record<string, string> = {
      "home-how-it-works": "how-it-works",
      "home-services": "explore",
      "home-why-us": "why-skillbarter",
      "home-faq": "faq",
    };

    return (
      <CmsBlockRenderer
        key={section.id}
        section={section}
        liveStats={stats}
        sectionId={spotlightMap[section.id] || section.id}
      />
    );
  };

  return (
    <div className="landing-page min-h-screen bg-[#f7f7f5] text-[#17233b] dark:bg-[#10141c] dark:text-[#f2f5f8]">
      {isPreview && activePage && (activePage.hasPendingDraft || activePage.status !== "PUBLISHED") && (
        <div role="status" className="bg-amber-100 px-4 py-2 text-center text-xs font-bold text-amber-900">
          CMS Preview Mode — Viewing staged homepage draft before publication.
        </div>
      )}
      {visibleSections.length > 0 ? visibleSections.map(renderSection) : renderSection(heroSection)}
      <SpotlightNavigation />
    </div>
  );
}
