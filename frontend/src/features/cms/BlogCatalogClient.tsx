"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { BlogCategoryDto, BlogPostDto } from "@skillbarter/shared";
import { api } from "../../services/api";
import { ArrowRight, Clock, Search, User } from "lucide-react";

export function BlogCatalogClient({
  initialPosts,
  initialCategories,
}: {
  initialPosts: BlogPostDto[];
  initialCategories: BlogCategoryDto[];
}) {
  const [posts, setPosts] = useState<BlogPostDto[]>(initialPosts);
  const [categories, setCategories] = useState<BlogCategoryDto[]>(initialCategories);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.cms.blog.list({
          search: search.trim() || undefined,
          category: selectedCategory === "all" ? undefined : selectedCategory,
          page,
          limit: 9,
        });
        if (active && res.items && !Array.isArray(res.items) && Array.isArray(res.items.items)) {
          setPosts(res.items.items);
          setCategories(Array.isArray(res.items.categories) ? res.items.categories : []);
          setTotalPages(Math.max(1, res.meta?.totalPages || 1));
        }
      } catch {
        // Preserve initial SSR posts on transient client network failure
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [page, search, selectedCategory]);

  const featured = posts.find((p) => p.isFeatured) || posts[0] || null;
  const remaining = featured ? posts.filter((p) => p.id !== featured.id) : posts;

  return (
    <section className="mx-auto max-w-7xl space-y-10 px-5 py-12 sm:px-8 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search blog articles"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search guides, topics, or tags..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Blog categories">
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setSelectedCategory("all");
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
              selectedCategory === "all"
                ? "bg-[#d31d24] text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setPage(1);
                setSelectedCategory(cat.slug);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                selectedCategory === cat.slug
                  ? "bg-[#d31d24] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {loading && posts.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">Loading articles...</p>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-[#2b3442] dark:bg-[#171c26]">
          No published articles match your filter.
        </div>
      ) : (
        <>
          {featured && (
            <article className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-[#2b3442] dark:bg-[#171c26] lg:grid-cols-2">
              {featured.coverImageUrl ? (
                <img
                  src={featured.coverImageUrl}
                  alt={featured.coverImageAlt || featured.title}
                  className="h-64 w-full object-cover lg:h-full"
                />
              ) : (
                <div className="flex min-h-[220px] items-center justify-center bg-[#17233b] p-8 text-white">
                  <div className="max-w-sm">
                    <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#f3a6aa]">Featured Article</span>
                    <p className="mt-2 text-xl font-bold">{featured.categoryName}</p>
                  </div>
                </div>
              )}
              <div className="flex flex-col justify-between p-6 sm:p-8">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-[#aab4c2]">
                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase text-[#b71920] dark:bg-[#2d1a1f] dark:text-[#ff858a]">
                      {featured.categoryName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {featured.readingTimeMinutes} min read
                    </span>
                  </div>
                  <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#f2f5f8]">
                    <Link href={`/blog/${featured.slug}`} className="hover:text-[#d31d24]">
                      {featured.title}
                    </Link>
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-[#c3ccd7]">{featured.excerpt}</p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-[#2b3442]">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-[#c3ccd7]">
                    <User className="h-3.5 w-3.5" aria-hidden="true" /> {featured.authorName}
                  </span>
                  <Link
                    href={`/blog/${featured.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#b71920] hover:underline dark:text-[#ff858a]"
                  >
                    Read article <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          )}

          {remaining.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {remaining.map((post) => (
                <article
                  key={post.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]"
                >
                  {post.coverImageUrl && (
                    <img src={post.coverImageUrl} alt={post.coverImageAlt || post.title} className="h-44 w-full object-cover" />
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-bold uppercase text-[#b71920] dark:text-[#ff858a]">{post.categoryName}</span>
                      <span>{post.readingTimeMinutes} min</span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-[#f2f5f8]">
                      <Link href={`/blog/${post.slug}`} className="hover:text-[#d31d24]">
                        {post.title}
                      </Link>
                    </h3>
                    <p className="mt-2 flex-1 text-xs leading-6 text-slate-600 dark:text-[#c3ccd7]">{post.excerpt}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-[#2b3442]">
                      <span className="text-slate-500">{post.authorName}</span>
                      <Link href={`/blog/${post.slug}`} className="font-bold text-[#b71920] hover:underline dark:text-[#ff858a]">
                        Read →
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
