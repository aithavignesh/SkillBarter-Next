"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { CmsPageDto } from "@skillbarter/shared";
import { api } from "../../services/api";
import { CmsBlockRenderer } from "./CmsBlockRenderer";

export function DynamicCmsPageClient({
  slug,
  initialPage,
  fallbackTitle,
  fallbackSubtitle,
  children,
}: {
  slug: string;
  initialPage: CmsPageDto | null;
  fallbackTitle: string;
  fallbackSubtitle: string;
  children?: React.ReactNode;
}) {
  const searchParams = useSearchParams();
  const isPreview = searchParams.get("preview") === "true";
  const [page, setPage] = useState<CmsPageDto | null>(initialPage);

  useEffect(() => {
    let active = true;
    // Refresh from API on client when previewing drafts or when SSR could not reach backend.
    if (isPreview || !initialPage) {
      api.cms
        .page(slug, isPreview)
        .then((res) => {
          if (active && res.page) setPage(res.page);
        })
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, [initialPage, isPreview, slug]);

  const sections = (page?.sections || []).filter((s) => s.visible !== false).sort((a, b) => a.order - b.order);

  return (
    <main className="min-h-[70vh] bg-[#f7f7f5] text-[#17233b] dark:bg-[#10141c] dark:text-[#f2f5f8]">
      {isPreview && page && page.status !== "PUBLISHED" && (
        <div role="status" className="bg-amber-100 px-4 py-2 text-center text-xs font-bold text-amber-900">
          CMS Preview Mode — This page is currently {page.status} and is not visible to public visitors.
        </div>
      )}

      {sections.length > 0 ? (
        sections.map((section) => <CmsBlockRenderer key={section.id} section={section} />)
      ) : (
        <section className="border-b border-slate-200 bg-white py-14 dark:border-[#2b3442] dark:bg-[#171c26]">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{fallbackTitle}</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 dark:text-[#c3ccd7]">{fallbackSubtitle}</p>
          </div>
        </section>
      )}
      {children}
    </main>
  );
}
