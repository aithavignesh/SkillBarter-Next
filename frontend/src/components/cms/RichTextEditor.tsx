"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
} from "lucide-react";

interface RichTextEditorProps {
  label: string;
  value: string;
  onChange: (nextHtml: string) => void;
  onPickMedia?: () => void;
  minHeightClass?: string;
}

export function RichTextEditor({
  label,
  value,
  onChange,
  onPickMedia,
  minHeightClass = "min-h-[180px]",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const [linkUrl, setLinkUrl] = useState("");
  const [showLinkInput, setShowLinkInput] = useState(false);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value || "";
    }
  }, [value]);

  const applyCommand = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      setShowLinkInput(false);
      return;
    }
    const safeHref =
      trimmed.startsWith("/") || trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("mailto:")
        ? trimmed
        : `https://${trimmed}`;
    applyCommand("createLink", safeHref);
    setLinkUrl("");
    setShowLinkInput(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span id={labelId} className="text-xs font-semibold text-slate-700 dark:text-[#c3ccd7]">
          {label}
        </span>
        {onPickMedia && (
          <button
            type="button"
            onClick={onPickMedia}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#edf2f7]"
          >
            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" /> Insert Media
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[#2b3442] dark:bg-[#171c26]">
        <div
          role="toolbar"
          aria-label={`${label} formatting`}
          className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-[#2b3442] dark:bg-[#1f2633]"
        >
          <button type="button" onClick={() => applyCommand("bold")} title="Bold" aria-label="Bold" className="rounded p-1.5 text-slate-700 hover:bg-slate-200 dark:text-[#c3ccd7] dark:hover:bg-[#2b3442]">
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => applyCommand("italic")} title="Italic" aria-label="Italic" className="rounded p-1.5 text-slate-700 hover:bg-slate-200 dark:text-[#c3ccd7] dark:hover:bg-[#2b3442]">
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => applyCommand("formatBlock", "H2")} title="Heading 2" aria-label="Heading 2" className="rounded p-1.5 text-slate-700 hover:bg-slate-200 dark:text-[#c3ccd7] dark:hover:bg-[#2b3442]">
            <Heading2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => applyCommand("formatBlock", "H3")} title="Heading 3" aria-label="Heading 3" className="rounded p-1.5 text-slate-700 hover:bg-slate-200 dark:text-[#c3ccd7] dark:hover:bg-[#2b3442]">
            <Heading3 className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => applyCommand("insertUnorderedList")} title="Bulleted list" aria-label="Bulleted list" className="rounded p-1.5 text-slate-700 hover:bg-slate-200 dark:text-[#c3ccd7] dark:hover:bg-[#2b3442]">
            <List className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => applyCommand("insertOrderedList")} title="Numbered list" aria-label="Numbered list" className="rounded p-1.5 text-slate-700 hover:bg-slate-200 dark:text-[#c3ccd7] dark:hover:bg-[#2b3442]">
            <ListOrdered className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => applyCommand("formatBlock", "BLOCKQUOTE")} title="Quote" aria-label="Blockquote" className="rounded p-1.5 text-slate-700 hover:bg-slate-200 dark:text-[#c3ccd7] dark:hover:bg-[#2b3442]">
            <Quote className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setShowLinkInput((prev) => !prev)} title="Add link" aria-label="Add link" className="rounded p-1.5 text-slate-700 hover:bg-slate-200 dark:text-[#c3ccd7] dark:hover:bg-[#2b3442]">
            <Link2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {showLinkInput && (
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-[#2b3442] dark:bg-[#171c26]">
            <input
              type="url"
              aria-label="Link URL"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://example.com or /discover"
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-[#2b3442] dark:bg-[#10141c] dark:text-[#edf2f7]"
            />
            <button type="button" onClick={applyLink} className="rounded-lg bg-[#d31d24] px-3 py-1 text-xs font-semibold text-white">
              Apply Link
            </button>
          </div>
        )}

        <div
          ref={editorRef}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={labelId}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => onChange(e.currentTarget.innerHTML)}
          className={`${minHeightClass} prose prose-sm max-w-none p-3.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-inset focus:ring-[#d31d24]/30 dark:prose-invert dark:text-[#edf2f7]`}
        />
      </div>
    </div>
  );
}
