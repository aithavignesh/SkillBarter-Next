"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  hasCmsPermission,
  type CmsBlockItem,
  type CmsBlockType,
  type CmsPageDto,
  type CmsRevisionDto,
  type CmsSection,
} from "@skillbarter/shared";
import { api } from "../../services/api";
import { RichTextEditor } from "../../components/cms/RichTextEditor";
import { MediaPickerModal } from "../../components/cms/MediaPickerModal";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  History,
  ImagePlus,
  Plus,
  Save,
  Trash2,
} from "lucide-react";

const BLOCK_TYPES: Array<{ value: CmsBlockType; label: string }> = [
  { value: "hero", label: "Hero Banner" },
  { value: "text", label: "Text / Editorial Section" },
  { value: "image_text", label: "Image & Text Split" },
  { value: "feature_grid", label: "Feature Grid" },
  { value: "stats", label: "Platform Statistics" },
  { value: "testimonials", label: "Testimonials Block" },
  { value: "faq", label: "FAQ Block" },
  { value: "cta", label: "Call-to-Action Banner" },
  { value: "gallery", label: "Gallery / Partners Showcase" },
  { value: "team", label: "Leadership / Team Grid" },
  { value: "milestones", label: "Milestones / Journey Steps" },
  { value: "values", label: "Core Values / Pillars" },
  { value: "legal_section", label: "Legal / Policy Section" },
  { value: "contact_info", label: "Contact Channels Metadata" },
  { value: "rich_text", label: "Rich Content Block" },
];

const STATUS_BADGE: Record<string, string> = {
  PUBLISHED: "bg-emerald-100 text-emerald-800",
  DRAFT: "bg-slate-100 text-slate-700",
  IN_REVIEW: "bg-amber-100 text-amber-800",
  SCHEDULED: "bg-blue-100 text-blue-800",
  ARCHIVED: "bg-rose-100 text-rose-800",
};

export function PageBuilderTab({
  userRole,
  onNotify,
}: {
  userRole: string;
  onNotify: (msg: string) => void;
}) {
  const canEdit = hasCmsPermission(userRole, "cms:content:edit");
  const canPublish = hasCmsPermission(userRole, "cms:content:publish");
  const canDelete = hasCmsPermission(userRole, "cms:content:delete");

  const [pages, setPages] = useState<CmsPageDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftPage, setDraftPage] = useState<CmsPageDto | null>(null);
  const [revisions, setRevisions] = useState<CmsRevisionDto[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newPageOpen, setNewPageOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [scheduleInput, setScheduleInput] = useState("");
  const [mediaTargetSectionId, setMediaTargetSectionId] = useState<string | null>(null);
  const [showRevisions, setShowRevisions] = useState(false);

  const loadPages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.cms.admin.listPages(1, statusFilter, search.trim() || undefined);
      setPages(res.items);
      if (!selectedId && res.items[0]) {
        setSelectedId(res.items[0].id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load CMS pages");
    } finally {
      setLoading(false);
    }
  }, [search, selectedId, statusFilter]);

  useEffect(() => {
    void loadPages();
  }, [loadPages]);

  const loadSinglePage = useCallback(async (id: string) => {
    try {
      const res = await api.cms.admin.getPage(id);
      setDraftPage(res.page);
      setRevisions(res.revisions);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load page details");
    }
  }, []);

  useEffect(() => {
    if (selectedId) void loadSinglePage(selectedId);
  }, [selectedId, loadSinglePage]);

  const handleCreatePage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.cms.admin.createPage({
        title: newTitle.trim(),
        slug: newSlug.trim().toLowerCase(),
        pageType: "custom",
        summary: "",
        showInNav: false,
        navOrder: 50,
        effectiveDate: "",
        legalReviewNote: "",
        seo: { title: newTitle.trim(), description: "", canonicalUrl: "", ogImage: "", noIndex: false },
        sections: [
          {
            id: `sec-${Date.now()}`,
            type: "hero",
            title: newTitle.trim(),
            subtitle: "Edit this page introduction in the Visual Page Builder.",
            badge: "Page",
            body: "",
            visible: true,
            order: 0,
            mediaUrl: "",
            mediaAlt: "",
            videoUrl: "",
            backgroundStyle: "light",
            items: [],
            metadata: {},
          },
        ],
      });
      setNewPageOpen(false);
      setNewTitle("");
      setNewSlug("");
      onNotify(`Page "${res.page.title}" created as Draft.`);
      setSelectedId(res.page.id);
      await loadPages();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not create page");
    }
  };

  const handleSave = async (saveAsDraft = false) => {
    if (!draftPage) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.cms.admin.updatePage(draftPage.id, {
        title: draftPage.title,
        slug: draftPage.slug,
        summary: draftPage.summary,
        seo: draftPage.seo,
        sections: draftPage.sections.map((sec, idx) => ({ ...sec, order: idx })),
        showInNav: draftPage.showInNav,
        navOrder: draftPage.navOrder,
        effectiveDate: draftPage.effectiveDate,
        legalReviewNote: draftPage.legalReviewNote,
        ...(saveAsDraft ? { saveAsDraft: true } : {}),
      });
      setDraftPage(res.page);
      if (res.page.status === "PUBLISHED" && !saveAsDraft) {
        await api.cms.admin.revalidate(["/", `/${res.page.slug}`]);
      }
      onNotify(
        saveAsDraft && res.page.status === "PUBLISHED"
          ? "Draft changes saved. Preview before publishing to update the live website."
          : "Page saved and revision recorded."
      );
      await Promise.all([loadPages(), loadSinglePage(res.page.id)]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handlePublishAction = async (
    action: "publish" | "unpublish" | "schedule" | "archive" | "submit_review"
  ) => {
    if (!draftPage) return;
    setSaving(true);
    setError(null);
    try {
      if (action === "publish" && canEdit) {
        await api.cms.admin.updatePage(draftPage.id, {
          title: draftPage.title,
          slug: draftPage.slug,
          summary: draftPage.summary,
          seo: draftPage.seo,
          sections: draftPage.sections.map((sec, idx) => ({ ...sec, order: idx })),
          showInNav: draftPage.showInNav,
          navOrder: draftPage.navOrder,
          effectiveDate: draftPage.effectiveDate,
          legalReviewNote: draftPage.legalReviewNote,
        });
      }
      const res = await api.cms.admin.publishPage(draftPage.id, {
        action,
        ...(action === "schedule" && scheduleInput ? { scheduledFor: new Date(scheduleInput).toISOString() } : {}),
      });
      setDraftPage(res.page);
      await api.cms.admin.revalidate(["/", `/${res.page.slug}`]);
      onNotify(`Page status updated to ${res.page.status}.`);
      await Promise.all([loadPages(), loadSinglePage(res.page.id)]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Publication update failed");
    } finally {
      setSaving(false);
    }
  };

  const updateSection = (sectionId: string, updater: (prev: CmsSection) => CmsSection) => {
    setDraftPage((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((sec) => (sec.id === sectionId ? updater(sec) : sec)),
          }
        : prev
    );
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    setDraftPage((prev) => {
      if (!prev) return prev;
      const targetIndex = index + delta;
      if (targetIndex < 0 || targetIndex >= prev.sections.length) return prev;
      const next = [...prev.sections];
      const [moved] = next.splice(index, 1);
      if (!moved) return prev;
      next.splice(targetIndex, 0, moved);
      return { ...prev, sections: next.map((sec, idx) => ({ ...sec, order: idx })) };
    });
  };

  const addSection = (type: CmsBlockType) => {
    const nextSection: CmsSection = {
      id: `sec-${Date.now().toString(36)}`,
      type,
      title: "New Section Heading",
      subtitle: "",
      badge: "",
      body: type === "text" || type === "rich_text" || type === "legal_section" ? "<p>Add your formatted copy here.</p>" : "",
      visible: true,
      order: draftPage?.sections.length ?? 0,
      mediaUrl: "",
      mediaAlt: "",
      videoUrl: "",
      backgroundStyle: "light",
      items: [],
      metadata: {},
    };
    setDraftPage((prev) => (prev ? { ...prev, sections: [...prev.sections, nextSection] } : prev));
  };

  const addBlockItem = (sectionId: string) => {
    const newItem: CmsBlockItem = {
      id: `item-${Date.now().toString(36)}`,
      title: "Card Title",
      subtitle: "",
      description: "Describe this feature or item.",
      badge: "",
      value: "",
      imageUrl: "",
      href: "",
      icon: "",
    };
    updateSection(sectionId, (sec) => ({ ...sec, items: [...(sec.items || []), newItem] }));
  };

  const previewHref = draftPage
    ? `${draftPage.slug === "home" ? "/" : `/${draftPage.slug}`}?preview=true`
    : "/";

  return (
    <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
      {/* Left Sidebar: Pages List */}
      <aside className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2b3442] dark:bg-[#10141c]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[#aab4c2]">
            Website Pages ({pages.length})
          </h3>
          {canEdit && (
            <button
              type="button"
              onClick={() => setNewPageOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#d31d24] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#b71920]"
            >
              <Plus className="h-3.5 w-3.5" /> New
            </button>
          )}
        </div>

        {newPageOpen && (
          <form onSubmit={handleCreatePage} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-[#2b3442] dark:bg-[#171c26]">
            <input
              required
              aria-label="New page title"
              placeholder="Page title"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (!newSlug) {
                  setNewSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/(^-|-$)/g, "")
                  );
                }
              }}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
            />
            <input
              required
              aria-label="New page URL slug"
              placeholder="url-slug"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
            />
            <div className="flex gap-2">
              <button type="submit" className="rounded-lg bg-[#d31d24] px-3 py-1 text-xs font-semibold text-white">Create</button>
              <button type="button" onClick={() => setNewPageOpen(false)} className="rounded-lg border px-2.5 py-1 text-xs">Cancel</button>
            </div>
          </form>
        )}

        <div className="flex gap-2">
          <input
            aria-label="Filter pages"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pages..."
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
          />
          <select
            aria-label="Filter pages by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
          >
            <option value="all">All</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <div className="max-h-[580px] space-y-1.5 overflow-y-auto pr-1">
          {loading ? (
            <p className="py-6 text-center text-xs text-slate-500">Loading pages...</p>
          ) : (
            pages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selectedId === p.id
                    ? "border-[#d31d24] bg-white shadow-sm dark:bg-[#171c26]"
                    : "border-slate-200 bg-white/70 hover:bg-white dark:border-[#2b3442] dark:bg-[#171c26]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-slate-900 dark:text-[#f2f5f8]">{p.title}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[p.status] || "bg-slate-100"}`}>
                    {p.status}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-slate-500">/{p.slug === "home" ? "" : p.slug}</p>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* Main Visual Block Editor */}
      <div className="space-y-6">
        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {error}
          </p>
        )}

        {!draftPage ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center text-sm text-slate-500">
            Select a website page on the left to inspect or edit its sections.
          </div>
        ) : (
          <>
            {/* Top Workflow Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-[#f2f5f8]">{draftPage.title}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGE[draftPage.status]}`}>
                    {draftPage.status}
                  </span>
                  {draftPage.hasPendingDraft && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                      Pending Draft
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Route: <code>/{draftPage.slug === "home" ? "" : draftPage.slug}</code> · Updated {new Date(draftPage.updatedAt).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={previewHref}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#c3ccd7]"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview
                </Link>
                <button
                  type="button"
                  onClick={() => setShowRevisions((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#c3ccd7]"
                >
                  <History className="h-3.5 w-3.5" /> Revisions ({revisions.length})
                </button>
                {canEdit && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSave(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" /> {saving ? "Saving..." : "Save Draft"}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void api.cms.admin.duplicatePage(draftPage.id).then(() => loadPages())}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#c3ccd7]"
                    >
                      <Copy className="h-3.5 w-3.5" /> Duplicate
                    </button>
                    {!canPublish && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handlePublishAction("submit_review")}
                        className="rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        Submit for Review
                      </button>
                    )}
                  </>
                )}
                {canPublish && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handlePublishAction("publish")}
                      className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Publish
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handlePublishAction("unpublish")}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#c3ccd7]"
                    >
                      Move to Draft
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handlePublishAction("archive")}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Archive
                    </button>
                  </>
                )}
                {canDelete && !["home", "privacy-policy", "terms-of-service"].includes(draftPage.slug) && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      if (!confirm(`Delete "${draftPage.title}"?`)) return;
                      await api.cms.admin.deletePage(draftPage.id);
                      setDraftPage(null);
                      setSelectedId(null);
                      onNotify("Page deleted.");
                      await loadPages();
                    }}
                    aria-label="Delete page"
                    className="rounded-xl border border-rose-200 px-2.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {canPublish && (
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-[#2b3442] dark:bg-[#10141c]">
                <label htmlFor="page-schedule-dt" className="text-xs font-semibold text-slate-700 dark:text-[#c3ccd7]">
                  Schedule Publication:
                </label>
                <input
                  id="page-schedule-dt"
                  type="datetime-local"
                  value={scheduleInput}
                  onChange={(e) => setScheduleInput(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
                />
                <button
                  type="button"
                  disabled={!scheduleInput || saving}
                  onClick={() => void handlePublishAction("schedule")}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
                >
                  Schedule Publish
                </button>
              </div>
            )}

            {showRevisions && (
              <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2b3442] dark:bg-[#10141c]">
                <h4 className="text-xs font-bold text-slate-800 dark:text-[#f2f5f8]">Revision History</h4>
                {revisions.length === 0 ? (
                  <p className="text-xs text-slate-500">No revisions recorded yet.</p>
                ) : (
                  revisions.map((rev) => (
                    <div key={rev.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26]">
                      <div>
                        <span className="font-bold">v{rev.version}</span> · {rev.summary} ·{" "}
                        <span className="text-slate-500">{rev.editorName} ({new Date(rev.createdAt).toLocaleString()})</span>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await api.cms.admin.restoreRevision(draftPage.id, rev.id);
                            setDraftPage(res.page);
                            onNotify(`Restored to v${rev.version}.`);
                            await loadSinglePage(draftPage.id);
                          }}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Page Metadata & SEO Card */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2b3442] dark:bg-[#171c26]">
              <h4 className="text-sm font-bold text-slate-900 dark:text-[#f2f5f8]">Page Settings &amp; SEO Metadata</h4>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cms-page-title" className="block text-xs font-semibold text-slate-700 dark:text-[#c3ccd7]">
                    Page Title
                  </label>
                  <input
                    id="cms-page-title"
                    disabled={!canEdit}
                    value={draftPage.title}
                    onChange={(e) => setDraftPage({ ...draftPage, title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                  />
                </div>
                <div>
                  <label htmlFor="cms-seo-title" className="block text-xs font-semibold text-slate-700 dark:text-[#c3ccd7]">
                    SEO Title
                  </label>
                  <input
                    id="cms-seo-title"
                    disabled={!canEdit}
                    value={draftPage.seo.title || ""}
                    onChange={(e) => setDraftPage({ ...draftPage, seo: { ...draftPage.seo, title: e.target.value } })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="cms-seo-desc" className="block text-xs font-semibold text-slate-700 dark:text-[#c3ccd7]">
                    SEO Meta Description
                  </label>
                  <textarea
                    id="cms-seo-desc"
                    disabled={!canEdit}
                    rows={2}
                    value={draftPage.seo.description || ""}
                    onChange={(e) => setDraftPage({ ...draftPage, seo: { ...draftPage.seo, description: e.target.value } })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                  />
                </div>
                {(draftPage.pageType === "privacy" || draftPage.pageType === "terms") && (
                  <>
                    <div>
                      <label htmlFor="cms-effective-date" className="block text-xs font-semibold text-slate-700 dark:text-[#c3ccd7]">
                        Effective Date
                      </label>
                      <input
                        id="cms-effective-date"
                        disabled={!canEdit}
                        value={draftPage.effectiveDate || ""}
                        onChange={(e) => setDraftPage({ ...draftPage, effectiveDate: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      />
                    </div>
                    <div>
                      <label htmlFor="cms-legal-note" className="block text-xs font-semibold text-slate-700 dark:text-[#c3ccd7]">
                        Legal Counsel Review Notice
                      </label>
                      <input
                        id="cms-legal-note"
                        disabled={!canEdit}
                        value={draftPage.legalReviewNote || ""}
                        onChange={(e) => setDraftPage({ ...draftPage, legalReviewNote: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Visual Sections Builder */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-[#f2f5f8]">
                  Visual Sections ({draftPage.sections.length})
                </h4>
                {canEdit && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Add section block type"
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          addSection(e.target.value as CmsBlockType);
                          e.target.value = "";
                        }
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
                    >
                      <option value="" disabled>+ Add Block Section...</option>
                      {BLOCK_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {draftPage.sections.map((section, idx) => (
                <div key={section.id} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-[#2b3442]">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-700 dark:bg-[#202733] dark:text-[#c3ccd7]">
                        #{idx + 1} · {section.type}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-[#f2f5f8]">
                        {section.title || "(Untitled Section)"}
                      </span>
                    </div>

                    {canEdit && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateSection(section.id, (s) => ({ ...s, visible: !s.visible }))}
                          title={section.visible ? "Hide section" : "Show section"}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            section.visible
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {section.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          {section.visible ? "Visible" : "Hidden"}
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, -1)}
                          aria-label="Move section up"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 disabled:opacity-30 dark:border-[#2b3442]"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draftPage.sections.length - 1}
                          onClick={() => moveSection(idx, 1)}
                          aria-label="Move section down"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 disabled:opacity-30 dark:border-[#2b3442]"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftPage((prev) =>
                              prev
                                ? { ...prev, sections: prev.sections.filter((s) => s.id !== section.id) }
                                : prev
                            )
                          }
                          aria-label="Remove section"
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#aab4c2]">Badge / Eyebrow</label>
                      <input
                        disabled={!canEdit}
                        value={section.badge || ""}
                        onChange={(e) => updateSection(section.id, (s) => ({ ...s, badge: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={`cms-sec-heading-${section.id}`} className="block text-[11px] font-semibold text-slate-600 dark:text-[#aab4c2]">Heading</label>
                      <input
                        id={`cms-sec-heading-${section.id}`}
                        disabled={!canEdit}
                        value={section.title || ""}
                        onChange={(e) => updateSection(section.id, (s) => ({ ...s, title: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#aab4c2]">Subtitle / Lead Text</label>
                      <input
                        disabled={!canEdit}
                        value={section.subtitle || ""}
                        onChange={(e) => updateSection(section.id, (s) => ({ ...s, subtitle: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#aab4c2]">Background Style</label>
                      <select
                        disabled={!canEdit}
                        value={section.backgroundStyle || "light"}
                        onChange={(e) =>
                          updateSection(section.id, (s) => ({
                            ...s,
                            backgroundStyle: e.target.value as CmsSection["backgroundStyle"],
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      >
                        <option value="light">Light Surface</option>
                        <option value="subtle">Subtle Warm</option>
                        <option value="dark">Deep Navy Dark</option>
                        <option value="accent">Brand Crimson Accent</option>
                      </select>
                    </div>
                  </div>

                  {/* Image / Banner / Video Fields */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#aab4c2]">Banner / Section Image</label>
                      <div className="mt-1 flex gap-2">
                        <input
                          disabled={!canEdit}
                          value={section.mediaUrl || ""}
                          onChange={(e) => updateSection(section.id, (s) => ({ ...s, mediaUrl: e.target.value }))}
                          placeholder="/api/v1/cms/media/..."
                          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                        />
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => setMediaTargetSectionId(section.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-[#2b3442]"
                          >
                            <ImagePlus className="h-3.5 w-3.5" /> Pick
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#aab4c2]">Optional Video URL</label>
                      <input
                        disabled={!canEdit}
                        value={section.videoUrl || ""}
                        onChange={(e) => updateSection(section.id, (s) => ({ ...s, videoUrl: e.target.value }))}
                        placeholder="https://... or /api/v1/cms/media/..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      />
                    </div>
                  </div>

                  {/* Primary & Secondary Buttons */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex gap-2">
                      <input
                        disabled={!canEdit}
                        placeholder="Primary Button Label"
                        value={section.ctaPrimary?.label || ""}
                        onChange={(e) =>
                          updateSection(section.id, (s) => ({
                            ...s,
                            ctaPrimary: { label: e.target.value, href: s.ctaPrimary?.href || "/register" },
                          }))
                        }
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      />
                      <input
                        disabled={!canEdit}
                        placeholder="/target-path"
                        value={section.ctaPrimary?.href || ""}
                        onChange={(e) =>
                          updateSection(section.id, (s) => ({
                            ...s,
                            ctaPrimary: { label: s.ctaPrimary?.label || "", href: e.target.value },
                          }))
                        }
                        className="w-32 rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <input
                        disabled={!canEdit}
                        placeholder="Secondary Button Label"
                        value={section.ctaSecondary?.label || ""}
                        onChange={(e) =>
                          updateSection(section.id, (s) => ({
                            ...s,
                            ctaSecondary: { label: e.target.value, href: s.ctaSecondary?.href || "/about" },
                          }))
                        }
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      />
                      <input
                        disabled={!canEdit}
                        placeholder="/target-path"
                        value={section.ctaSecondary?.href || ""}
                        onChange={(e) =>
                          updateSection(section.id, (s) => ({
                            ...s,
                            ctaSecondary: { label: s.ctaSecondary?.label || "", href: e.target.value },
                          }))
                        }
                        className="w-32 rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
                      />
                    </div>
                  </div>

                  {/* Rich Text Body for Editorial / Legal / Image-Text Blocks */}
                  {["text", "rich_text", "image_text", "legal_section"].includes(section.type) && canEdit && (
                    <RichTextEditor
                      label="Formatted Section Body"
                      value={section.body || ""}
                      onChange={(html) => updateSection(section.id, (s) => ({ ...s, body: html }))}
                    />
                  )}

                  {/* Contact Page Direct Channels Form (no JSON editing) */}
                  {section.type === "contact_info" && (
                    <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2b3442] dark:bg-[#10141c] sm:grid-cols-2">
                      {(
                        [
                          ["email", "Business Email"],
                          ["phone", "Phone Number"],
                          ["address", "Business Address"],
                          ["supportHours", "Support Hours"],
                          ["mapEmbedUrl", "Optional Google Maps Embed URL"],
                          ["githubUrl", "GitHub / Social URL"],
                        ] as const
                      ).map(([metaKey, metaLabel]) => (
                        <div key={metaKey}>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#aab4c2]">{metaLabel}</label>
                          <input
                            disabled={!canEdit}
                            value={section.metadata?.[metaKey] || ""}
                            onChange={(e) =>
                              updateSection(section.id, (s) => ({
                                ...s,
                                metadata: { ...(s.metadata || {}), [metaKey]: e.target.value },
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Block Items Builder (Features, Team, Milestones, Values, Gallery) */}
                  {["feature_grid", "team", "milestones", "values", "gallery"].includes(section.type) && (
                    <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-[#2b3442]">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Cards / Items ({section.items?.length || 0})
                        </span>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => addBlockItem(section.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50 dark:border-[#2b3442]"
                          >
                            <Plus className="h-3 w-3" /> Add Card
                          </button>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {(section.items || []).map((item, itemIdx) => (
                          <div key={item.id} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2b3442] dark:bg-[#10141c]">
                            <div className="flex items-center justify-between gap-2">
                              <input
                                disabled={!canEdit}
                                placeholder="Badge / Role"
                                value={item.badge || item.subtitle || ""}
                                onChange={(e) =>
                                  updateSection(section.id, (s) => ({
                                    ...s,
                                    items: (s.items || []).map((entry, idx2) =>
                                      idx2 === itemIdx ? { ...entry, badge: e.target.value, subtitle: e.target.value } : entry
                                    ),
                                  }))
                                }
                                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] dark:border-[#2b3442] dark:bg-[#171c26]"
                              />
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSection(section.id, (s) => ({
                                      ...s,
                                      items: (s.items || []).filter((_, idx2) => idx2 !== itemIdx),
                                    }))
                                  }
                                  className="text-rose-600 hover:text-rose-800"
                                  aria-label="Remove item"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                            <input
                              disabled={!canEdit}
                              placeholder="Item Title"
                              value={item.title}
                              onChange={(e) =>
                                updateSection(section.id, (s) => ({
                                  ...s,
                                  items: (s.items || []).map((entry, idx2) =>
                                    idx2 === itemIdx ? { ...entry, title: e.target.value } : entry
                                  ),
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-[#2b3442] dark:bg-[#171c26]"
                            />
                            <textarea
                              disabled={!canEdit}
                              rows={2}
                              placeholder="Item Description"
                              value={item.description || ""}
                              onChange={(e) =>
                                updateSection(section.id, (s) => ({
                                  ...s,
                                  items: (s.items || []).map((entry, idx2) =>
                                    idx2 === itemIdx ? { ...entry, description: e.target.value } : entry
                                  ),
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#171c26]"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <MediaPickerModal
        open={Boolean(mediaTargetSectionId)}
        onClose={() => setMediaTargetSectionId(null)}
        onSelect={(asset) => {
          if (mediaTargetSectionId) {
            updateSection(mediaTargetSectionId, (sec) => ({
              ...sec,
              mediaUrl: asset.url,
              mediaAlt: asset.altText || sec.mediaAlt,
            }));
          }
        }}
      />
    </div>
  );
}
