"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { MediaAssetDto } from "@skillbarter/shared";
import { api } from "../../services/api";
import { Check, FileText, Search, Upload, Video, X } from "lucide-react";

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAssetDto) => void;
  kindFilter?: "all" | "image" | "video" | "document";
}

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  kindFilter = "all",
}: MediaPickerModalProps) {
  const [assets, setAssets] = useState<MediaAssetDto[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.cms.admin.listMedia({
        kind: kindFilter === "all" ? undefined : kindFilter,
        search: search.trim() || undefined,
      });
      setAssets(res.items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not load media library");
    } finally {
      setLoading(false);
    }
  }, [kindFilter, search]);

  useEffect(() => {
    if (open) {
      void loadAssets();
    }
  }, [loadAssets, open]);

  if (!open) return null;

  const handleQuickUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", "general");
      const res = await api.cms.admin.uploadMedia(fd);
      setAssets((prev) => [res.asset, ...prev]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select media asset"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-[#2b3442] dark:bg-[#171c26]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-[#2b3442]">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-[#f2f5f8]">Media Library</h2>
            <p className="text-xs text-slate-500 dark:text-[#aab4c2]">Select an existing asset or upload a new file.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media picker"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-[#c3ccd7] dark:hover:bg-[#202733]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-3 dark:border-[#2b3442]">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Search media assets"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void loadAssets();
              }}
              placeholder="Search filename or alt text..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
            />
          </div>
          <button
            type="button"
            onClick={() => void loadAssets()}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#c3ccd7]"
          >
            Search
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#d31d24] px-3 py-2 text-xs font-semibold text-white hover:bg-[#b71920]">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {uploading ? "Uploading..." : "Upload File"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,application/pdf"
              className="sr-only"
              onChange={handleQuickUpload}
              disabled={uploading}
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="mx-5 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="py-12 text-center text-xs text-slate-500">Loading media assets...</p>
          ) : assets.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500">No media files found. Upload an image, video, or PDF above.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    onClose();
                  }}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-left transition hover:border-[#d31d24] dark:border-[#2b3442] dark:bg-[#10141c]"
                >
                  <div className="relative flex h-24 w-full items-center justify-center bg-slate-100 dark:bg-[#1f2633]">
                    {asset.kind === "image" ? (
                      <img src={asset.url} alt={asset.altText || asset.originalName} className="h-full w-full object-cover" />
                    ) : asset.kind === "video" ? (
                      <Video className="h-6 w-6 text-slate-500" />
                    ) : (
                      <FileText className="h-6 w-6 text-slate-500" />
                    )}
                    <span className="absolute right-1.5 top-1.5 hidden rounded-full bg-[#d31d24] p-1 text-white group-hover:flex">
                      <Check className="h-3 w-3" />
                    </span>
                  </div>
                  <div className="p-2">
                    <p className="truncate text-[11px] font-semibold text-slate-800 dark:text-[#edf2f7]">
                      {asset.originalName}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {asset.category} · {Math.max(1, Math.round(asset.sizeBytes / 1024))} KB
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
