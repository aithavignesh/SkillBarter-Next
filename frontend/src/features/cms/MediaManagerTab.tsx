"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { MediaAssetDto } from "@skillbarter/shared";
import { api } from "../../services/api";
import { Copy, FileText, RefreshCw, Search, Trash2, Upload, Video } from "lucide-react";

export function MediaManagerTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [assets, setAssets] = useState<MediaAssetDto[]>([]);
  const [kindFilter, setKindFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadCategory, setUploadCategory] = useState("general");
  const [uploadAltText, setUploadAltText] = useState("");
  const [editing, setEditing] = useState<MediaAssetDto | null>(null);
  const [editAlt, setEditAlt] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editCategory, setEditCategory] = useState("general");
  const [error, setError] = useState<string | null>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.cms.admin.listMedia({
        kind: kindFilter,
        category: categoryFilter,
        search: search.trim() || undefined,
      });
      setAssets(res.items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load media library");
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, kindFilter, search]);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", uploadCategory);
      fd.append("altText", uploadAltText);
      await api.cms.admin.uploadMedia(fd);
      setUploadAltText("");
      onNotify("Media file uploaded successfully.");
      await loadMedia();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleReplace = async (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append("file", file);
      await api.cms.admin.replaceMedia(id, fd);
      onNotify("Media asset replaced.");
      await loadMedia();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Replace failed");
    } finally {
      e.target.value = "";
    }
  };

  const handleDelete = async (asset: MediaAssetDto) => {
    if (!confirm(`Delete "${asset.originalName}"? Pages referencing this URL will show a broken image.`)) return;
    try {
      await api.cms.admin.deleteMedia(asset.id);
      onNotify("Media asset deleted.");
      await loadMedia();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const saveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await api.cms.admin.updateMediaMeta(editing.id, {
        altText: editAlt,
        caption: editCaption,
        category: editCategory,
      });
      setEditing(null);
      onNotify("Media metadata updated.");
      await loadMedia();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update metadata");
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2b3442] dark:bg-[#10141c] lg:grid-cols-[1fr_1fr_auto]">
        <div>
          <label htmlFor="media-upload-category" className="block text-xs font-semibold text-slate-700 dark:text-[#c3ccd7]">
            Upload Category
          </label>
          <select
            id="media-upload-category"
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
          >
            {["general", "hero", "blog", "services", "clients", "team"].map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="media-upload-alt" className="block text-xs font-semibold text-slate-700 dark:text-[#c3ccd7]">
            Alt Text (Accessibility)
          </label>
          <input
            id="media-upload-alt"
            type="text"
            value={uploadAltText}
            onChange={(e) => setUploadAltText(e.target.value)}
            placeholder="Describe image for screen readers..."
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
          />
        </div>
        <div className="flex items-end">
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#d31d24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b71920]">
            <Upload className="h-4 w-4" aria-hidden="true" />
            {uploading ? "Uploading..." : "Upload PNG / JPG / WebP / MP4 / PDF"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,application/pdf"
              className="sr-only"
              onChange={handleUpload}
              disabled={uploading}
            />
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            aria-label="Search media library"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by file name or alt text..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
          />
        </div>
        <select
          aria-label="Filter by media type"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
        >
          <option value="all">All types</option>
          <option value="image">Images</option>
          <option value="video">Videos</option>
          <option value="document">Documents (PDF)</option>
        </select>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
        >
          <option value="all">All categories</option>
          {["general", "hero", "blog", "services", "clients", "team"].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}

      {editing && (
        <form onSubmit={saveMeta} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2b3442] dark:bg-[#10141c]">
          <p className="text-xs font-bold text-slate-900 dark:text-[#f2f5f8]">Editing: {editing.originalName}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              aria-label="Edit alt text"
              value={editAlt}
              onChange={(e) => setEditAlt(e.target.value)}
              placeholder="Alt text"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
            />
            <input
              aria-label="Edit caption"
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              placeholder="Caption"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
            />
            <input
              aria-label="Edit category"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
              placeholder="Category"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="rounded-lg bg-[#d31d24] px-3 py-1.5 text-xs font-semibold text-white">Save Metadata</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="py-12 text-center text-sm text-slate-500">Loading media library...</p>
      ) : assets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-[#2b3442] dark:bg-[#10141c]">
          No media assets uploaded yet. Upload images, videos, or PDFs above.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => (
            <div key={asset.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
              <div className="flex h-40 items-center justify-center bg-slate-100 dark:bg-[#10141c]">
                {asset.kind === "image" ? (
                  <img src={asset.url} alt={asset.altText || asset.originalName} className="h-full w-full object-cover" />
                ) : asset.kind === "video" ? (
                  <Video className="h-10 w-10 text-slate-400" />
                ) : (
                  <FileText className="h-10 w-10 text-slate-400" />
                )}
              </div>
              <div className="space-y-2 p-4">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-[#f2f5f8]">{asset.originalName}</p>
                <p className="text-[11px] text-slate-500 dark:text-[#aab4c2]">
                  {asset.category} · {Math.max(1, Math.round(asset.sizeBytes / 1024))} KB
                  {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ""}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(asset.url);
                      onNotify("Media URL copied.");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#c3ccd7]"
                  >
                    <Copy className="h-3 w-3" /> Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(asset);
                      setEditAlt(asset.altText);
                      setEditCaption(asset.caption);
                      setEditCategory(asset.category);
                    }}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#c3ccd7]"
                  >
                    Edit Info
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#c3ccd7]">
                    <RefreshCw className="h-3 w-3" /> Replace
                    <input type="file" className="sr-only" onChange={(e) => handleReplace(asset.id, e)} />
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleDelete(asset)}
                    aria-label={`Delete ${asset.originalName}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
