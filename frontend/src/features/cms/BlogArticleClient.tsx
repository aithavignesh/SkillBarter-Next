"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { BlogPostDto } from "@skillbarter/shared";
import { api } from "../../services/api";
import { sanitizeDisplayHtml } from "../../lib/cmsServer";
import { ArrowLeft, Calendar, Clock, Copy, Share2, User } from "lucide-react";

export function BlogArticleClient({
  slug,
  initialPost,
  initialRelated,
}: {
  slug: string;
  initialPost: BlogPostDto | null;
  initialRelated: BlogPostDto[];
}) {
  const searchParams = useSearchParams();
  const isPreview = searchParams.get("preview") === "true";
  const [post, setPost] = useState<BlogPostDto | null>(initialPost);
  const [related, setRelated] = useState<BlogPostDto[]>(initialRelated);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    if (isPreview || !initialPost) {
      api.cms.blog
        .get(slug, isPreview)
        .then((res) => {
          if (active) {
            setPost(res.post);
            setRelated(res.related);
          }
        })
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, [initialPost, isPreview, slug]);

  if (!post) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-[#f2f5f8]">Article not found</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-[#c3ccd7]">
          This article may have been archived or is still in draft review.
        </p>
        <Link href="/blog" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#d31d24] px-5 py-2.5 text-xs font-semibold text-white">
          <ArrowLeft className="h-4 w-4" /> Back to Blog
        </Link>
      </main>
    );
  }

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <main className="min-h-screen bg-[#f7f7f5] py-12 dark:bg-[#10141c]">
      <article className="mx-auto max-w-4xl px-5 sm:px-8">
        <Link href="/blog" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#b71920] hover:underline dark:text-[#ff858a]">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to All Articles
        </Link>

        {isPreview && post.status !== "PUBLISHED" && (
          <div role="status" className="mt-4 rounded-xl bg-amber-100 px-4 py-2 text-xs font-bold text-amber-900">
            CMS Preview Mode — Article status: {post.status}
          </div>
        )}

        <header className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26] sm:p-10">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-[#aab4c2]">
            <span className="rounded-full bg-red-50 px-3 py-1 text-[11px] font-bold uppercase text-[#b71920] dark:bg-[#2d1a1f] dark:text-[#ff858a]">
              {post.categoryName}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {post.readingTimeMinutes} min read
            </span>
            {post.publishedAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> {new Date(post.publishedAt).toLocaleDateString()}
              </span>
            )}
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-[#f2f5f8] sm:text-4xl">
            {post.title}
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-600 dark:text-[#c3ccd7]">{post.excerpt}</p>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5 dark:border-[#2b3442]">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-[#edf2f7]">
              <User className="h-4 w-4 text-[#d31d24]" aria-hidden="true" />
              <span>{post.authorName}</span>
              <span className="font-normal text-slate-500">· {post.authorRole}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (shareUrl) void navigator.clipboard?.writeText(shareUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2500);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-[#2b3442]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" /> {copied ? "Link Copied" : "Share Link"}
              </button>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-[#2b3442]"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> LinkedIn
              </a>
            </div>
          </div>
        </header>

        {post.coverImageUrl && (
          <div className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-[#2b3442]">
            <img src={post.coverImageUrl} alt={post.coverImageAlt || post.title} className="max-h-[420px] w-full object-cover" />
          </div>
        )}

        <div
          className="prose prose-slate mt-8 max-w-none rounded-3xl border border-slate-200 bg-white p-6 leading-7 shadow-sm dark:prose-invert dark:border-[#2b3442] dark:bg-[#171c26] sm:p-10"
          dangerouslySetInnerHTML={{ __html: sanitizeDisplayHtml(post.content) }}
        />

        {post.tags.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Link
                key={tag}
                href={`/blog`}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {related.length > 0 && (
          <section className="mt-12 space-y-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-[#f2f5f8]">Related Articles</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/blog/${item.slug}`}
                  className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#d31d24] dark:border-[#2b3442] dark:bg-[#171c26]"
                >
                  <p className="text-[10px] font-bold uppercase text-[#b71920]">{item.categoryName}</p>
                  <h3 className="mt-1 text-sm font-bold">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{item.readingTimeMinutes} min read</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </main>
  );
}
