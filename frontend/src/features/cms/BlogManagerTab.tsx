"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { hasCmsPermission, type BlogCategoryDto, type BlogPostDto } from "@skillbarter/shared";
import { api } from "../../services/api";
import { RichTextEditor } from "../../components/cms/RichTextEditor";
import { MediaPickerModal } from "../../components/cms/MediaPickerModal";
import { Eye, ImagePlus, Plus, Trash2 } from "lucide-react";

export function BlogManagerTab({
  userRole,
  onNotify,
}: {
  userRole: string;
  onNotify: (msg: string) => void;
}) {
  const canEdit = hasCmsPermission(userRole, "cms:content:edit");
  const canPublish = hasCmsPermission(userRole, "cms:content:publish");
  const canDelete = hasCmsPermission(userRole, "cms:content:delete");

  const [posts, setPosts] = useState<BlogPostDto[]>([]);
  const [categories, setCategories] = useState<BlogCategoryDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Form state for create or edit
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("<p>Write your article content here.</p>");
  const [categoryId, setCategoryId] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [authorRole, setAuthorRole] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [scheduleInput, setScheduleInput] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [postsRes, catsRes] = await Promise.all([
        api.cms.admin.listBlogPosts(1),
        api.cms.admin.listBlogCategories(),
      ]);
      setPosts(postsRes.items);
      setCategories(catsRes.items);
      if (!categoryId && catsRes.items[0]) {
        setCategoryId(catsRes.items[0].id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load blog posts");
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const selectPost = (post: BlogPostDto) => {
    setSelectedId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setExcerpt(post.excerpt);
    setContent(post.content);
    setCategoryId(post.categoryId);
    setTagsText(post.tags.join(", "));
    setCoverImageUrl(post.coverImageUrl || "");
    setAuthorName(post.authorName);
    setAuthorRole(post.authorRole);
    setIsFeatured(post.isFeatured);
    setSeoTitle(post.seo?.title || "");
    setSeoDescription(post.seo?.description || "");
  };

  const resetToNew = () => {
    setSelectedId(null);
    setTitle("");
    setSlug("");
    setExcerpt("");
    setContent("<p>Start writing...</p>");
    setTagsText("");
    setCoverImageUrl("");
    setAuthorName("");
    setAuthorRole("");
    setIsFeatured(false);
    setSeoTitle("");
    setSeoDescription("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim().toLowerCase(),
        excerpt: excerpt.trim(),
        content,
        categoryId,
        tags: tagsText.split(",").map((t) => t.trim()).filter(Boolean),
        coverImageUrl: coverImageUrl.trim(),
        coverImageAlt: "",
        authorName: authorName.trim() || undefined,
        authorRole: authorRole.trim() || undefined,
        isFeatured,
        seo: { title: seoTitle.trim(), description: seoDescription.trim(), canonicalUrl: "", ogImage: coverImageUrl.trim(), noIndex: false },
      };

      if (selectedId) {
        const res = await api.cms.admin.updateBlogPost(selectedId, payload);
        await api.cms.admin.revalidate(["/", "/blog", `/blog/${res.post.slug}`]);
        onNotify("Blog article updated.");
      } else {
        const res = await api.cms.admin.createBlogPost(payload);
        setSelectedId(res.post.id);
        onNotify("Blog article created as Draft.");
      }
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save article");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (action: "publish" | "unpublish" | "schedule" | "archive" | "submit_review") => {
    if (!selectedId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.cms.admin.publishBlogPost(selectedId, {
        action,
        ...(action === "schedule" && scheduleInput ? { scheduledFor: new Date(scheduleInput).toISOString() } : {}),
      });
      await api.cms.admin.revalidate(["/", "/blog", `/blog/${res.post.slug}`]);
      onNotify(`Article set to ${res.post.status}.`);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Publication action failed");
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async () => {
    const cleanName = newCategoryName.trim();
    if (!cleanName) return;
    try {
      await api.cms.admin.createBlogCategory({
        name: cleanName,
        slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        description: "",
        color: "#d31d24",
        order: categories.length + 1,
        isActive: true,
      });
      setNewCategoryName("");
      onNotify(`Added category "${cleanName}".`);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Category creation failed");
    }
  };

  const activePost = posts.find((p) => p.id === selectedId) || null;

  return (
    <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
      <aside className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2b3442] dark:bg-[#10141c]">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[#aab4c2]">
            Articles ({posts.length})
          </h3>
          {canEdit && (
            <button
              type="button"
              onClick={resetToNew}
              className="inline-flex items-center gap-1 rounded-lg bg-[#d31d24] px-2.5 py-1.5 text-[11px] font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> New Post
            </button>
          )}
        </div>

        <div className="max-h-[420px] space-y-1.5 overflow-y-auto">
          {loading ? (
            <p className="py-6 text-center text-xs text-slate-500">Loading posts...</p>
          ) : (
            posts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => selectPost(post)}
                className={`w-full rounded-xl border p-3 text-left ${
                  selectedId === post.id
                    ? "border-[#d31d24] bg-white shadow-sm dark:bg-[#171c26]"
                    : "border-slate-200 bg-white/70 dark:border-[#2b3442] dark:bg-[#171c26]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-slate-900 dark:text-[#f2f5f8]">{post.title}</span>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {post.status}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-slate-500">{post.categoryName}</p>
              </button>
            ))
          )}
        </div>

        {canEdit && (
          <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-[#2b3442]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Blog Categories</p>
            <div className="flex gap-1.5">
              <input
                aria-label="New blog category"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="New category..."
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#171c26]"
              />
              <button type="button" onClick={handleAddCategory} className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white">
                Add
              </button>
            </div>
          </div>
        )}
      </aside>

      <div className="space-y-5">
        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </p>
        )}

        {activePost && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#2b3442] dark:bg-[#171c26]">
            <div className="text-xs">
              <span className="font-bold">Status: {activePost.status}</span> · /blog/{activePost.slug}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/blog/${activePost.slug}?preview=true`} target="_blank" className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold">
                <Eye className="h-3.5 w-3.5" /> Preview
              </Link>
              {canPublish && (
                <>
                  <button type="button" onClick={() => void handlePublish("publish")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Publish</button>
                  <button type="button" onClick={() => void handlePublish("unpublish")} className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold">Draft</button>
                  <button type="button" onClick={() => void handlePublish("archive")} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700">Archive</button>
                  <input type="datetime-local" aria-label="Schedule blog post date" value={scheduleInput} onChange={(e) => setScheduleInput(e.target.value)} className="rounded-lg border px-2 py-1 text-xs" />
                  <button type="button" disabled={!scheduleInput} onClick={() => void handlePublish("schedule")} className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40">Schedule</button>
                </>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm("Delete this blog post?")) return;
                    await api.cms.admin.deleteBlogPost(activePost.id);
                    resetToNew();
                    onNotify("Article deleted.");
                    await loadAll();
                  }}
                  aria-label="Delete blog post"
                  className="rounded-lg border border-rose-200 p-1.5 text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2b3442] dark:bg-[#171c26]">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold">Title</label>
              <input
                required
                disabled={!canEdit}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!selectedId) {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""));
                  }
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">Slug</label>
              <input required disabled={!canEdit} value={slug} onChange={(e) => setSlug(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
            <div>
              <label className="block text-xs font-semibold">Category</label>
              <select disabled={!canEdit} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]">
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold">Tags (comma-separated)</label>
              <input disabled={!canEdit} value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="exchanges, mentoring" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
            <div>
              <label className="block text-xs font-semibold">Author Name</label>
              <input disabled={!canEdit} value={authorName} onChange={(e) => setAuthorName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
            <div>
              <label className="block text-xs font-semibold">Cover Image URL</label>
              <div className="mt-1 flex gap-2">
                <input disabled={!canEdit} value={coverImageUrl} onChange={(e) => setCoverImageUrl(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                {canEdit && (
                  <button type="button" onClick={() => setMediaOpen(true)} className="inline-flex items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold">
                    <ImagePlus className="h-3.5 w-3.5" /> Pick
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold">Excerpt</label>
            <textarea required disabled={!canEdit} rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
          </div>

          {canEdit && (
            <RichTextEditor label="Article Content" value={content} onChange={setContent} onPickMedia={() => setMediaOpen(true)} minHeightClass="min-h-[240px]" />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold">SEO Title</label>
              <input disabled={!canEdit} value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
            <div>
              <label className="block text-xs font-semibold">SEO Description</label>
              <input disabled={!canEdit} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" disabled={!canEdit} checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
              Feature this article on Blog page
            </label>
            {canEdit && (
              <button type="submit" disabled={saving} className="rounded-xl bg-[#d31d24] px-5 py-2 text-xs font-semibold text-white hover:bg-[#b71920]">
                {saving ? "Saving..." : selectedId ? "Update Article" : "Save Draft Article"}
              </button>
            )}
          </div>
        </form>
      </div>

      <MediaPickerModal open={mediaOpen} onClose={() => setMediaOpen(false)} kindFilter="image" onSelect={(asset) => setCoverImageUrl(asset.url)} />
    </div>
  );
}
