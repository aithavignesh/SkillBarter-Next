"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FilePlus2, Pencil, Search, Trash2, UploadCloud } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { api, CmsContentItem, CmsContentStatus, CmsContentType } from "../../../services/api";
import { AppPageShell } from "../../../components/ui/AppPageShell";

const contentTypes: { value: CmsContentType; label: string }[] = [
  { value: "page", label: "Website page" }, { value: "service", label: "Service / product" },
  { value: "blog", label: "Blog / insight" }, { value: "career", label: "Career opening" },
  { value: "client", label: "Client / partner" }, { value: "testimonial", label: "Testimonial" },
  { value: "faq", label: "FAQ" }, { value: "legal", label: "Legal page" },
];

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 dark:border-[#344052] dark:bg-[#171c26] dark:text-white";
const emptyForm = { type: "page" as CmsContentType, slug: "", title: "", excerpt: "", body: "", status: "draft" as CmsContentStatus };

export default function AdminCmsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CmsContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<CmsContentItem | null>(null);
  const [form, setForm] = useState(emptyForm);

  const loadItems = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await api.cms.list(typeFilter as CmsContentType || undefined, statusFilter as CmsContentStatus || undefined, search || undefined);
      setItems(result.items);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load CMS content."); }
    finally { setLoading(false); }
  }, [typeFilter, statusFilter, search]);

  useEffect(() => {
    if (!authLoading && (!user || !["admin", "owner"].includes(user.role))) router.replace("/dashboard");
    else if (!authLoading && user) void loadItems();
  }, [authLoading, user, router, loadItems]);

  const beginCreate = () => { setEditing(null); setForm(emptyForm); setError(""); };
  const beginEdit = (item: CmsContentItem) => {
    setEditing(item);
    setForm({ type: item.type, slug: item.slug, title: item.title, excerpt: item.excerpt, body: item.body, status: item.status });
    setError("");
  };

  const saveContent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const payload = { ...form, data: editing?.data || {} };
      if (editing) await api.cms.update(editing.id, payload);
      else await api.cms.create(payload);
      setEditing(null); setForm(emptyForm); await loadItems();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save content."); }
    finally { setSaving(false); }
  };

  const deleteContent = async (item: CmsContentItem) => {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    try { await api.cms.remove(item.id); await loadItems(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to delete content."); }
  };

  if (authLoading || !user) return <div className="p-12 text-center text-sm text-slate-500">Loading CMS...</div>;

  return (
    <AppPageShell eyebrow="Website content management" title="Content Management System"
      description="Create, edit and publish website content. Only published entries are visible through the public content API."
      icon={<FilePlus2 className="h-4 w-4" aria-hidden="true" />}
      actions={<Link href="/admin" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-[#344052] dark:text-slate-200"><ArrowLeft className="h-3.5 w-3.5" /> Admin dashboard</Link>}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(340px,.8fr)]">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-base font-bold text-slate-900 dark:text-white">Website content</h2><p className="mt-1 text-xs text-slate-500">{items.length} records in this view</p></div>
            <button type="button" onClick={beginCreate} className="inline-flex items-center gap-2 rounded-lg bg-[#d31d24] px-3 py-2 text-xs font-bold text-white"><FilePlus2 className="h-4 w-4" /> New content</button>
          </div>
          <div className="mb-4 grid gap-2 sm:grid-cols-3">
            <label className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input aria-label="Search content" className={inputClass + " pl-9"} placeholder="Search title or slug" value={search} onChange={e => setSearch(e.target.value)} /></label>
            <select aria-label="Filter content type" className={inputClass} value={typeFilter} onChange={e => setTypeFilter(e.target.value)}><option value="">All content types</option>{contentTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
            <select aria-label="Filter publication status" className={inputClass} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="">All statuses</option><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select>
          </div>
          {error && <p role="alert" className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          {loading ? <p className="p-8 text-center text-sm text-slate-500">Loading content...</p> : items.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No content found. Create your first CMS entry.</div> : (
            <div className="space-y-2">{items.map(item => <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-[#2b3442]">
              <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">{item.title}</h3><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${item.status === "published" ? "bg-emerald-50 text-emerald-700" : item.status === "draft" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{item.status}</span></div><p className="mt-1 text-xs text-slate-500">{item.type} · /{item.slug}</p></div>
              <div className="flex gap-1"><button type="button" onClick={() => beginEdit(item)} aria-label={`Edit ${item.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => void deleteContent(item)} aria-label={`Delete ${item.title}`} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button></div>
            </article>)}</div>
          )}
        </section>

        <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
          <div className="mb-4"><h2 className="text-base font-bold text-slate-900 dark:text-white">{editing ? "Edit content" : "Create content"}</h2><p className="mt-1 text-xs text-slate-500">Save as draft or publish when ready.</p></div>
          <form onSubmit={saveContent} className="space-y-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Content type<select required className={inputClass + " mt-1"} value={form.type} disabled={Boolean(editing)} onChange={e => setForm(v => ({...v,type:e.target.value as CmsContentType}))}>{contentTypes.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Title<input required maxLength={180} className={inputClass + " mt-1"} value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))} /></label>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">URL slug<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={160} placeholder="about-skillbarter" className={inputClass + " mt-1"} value={form.slug} onChange={e=>setForm(v=>({...v,slug:e.target.value.toLowerCase().replace(/\s+/g,"-")}))} /></label>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Short description<textarea rows={2} maxLength={500} className={inputClass + " mt-1"} value={form.excerpt} onChange={e=>setForm(v=>({...v,excerpt:e.target.value}))} /></label>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Main content<textarea rows={8} maxLength={100000} className={inputClass + " mt-1"} value={form.body} onChange={e=>setForm(v=>({...v,body:e.target.value}))} /></label>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Publication status<select className={inputClass + " mt-1"} value={form.status} onChange={e=>setForm(v=>({...v,status:e.target.value as CmsContentStatus}))}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
            <div className="flex flex-wrap gap-2 pt-2"><button disabled={saving} className="rounded-lg bg-[#d31d24] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving..." : editing ? "Save changes" : "Create content"}</button><button type="button" onClick={beginCreate} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-[#344052] dark:text-slate-200">Clear</button></div>
            <p className="text-[11px] leading-5 text-slate-500"><UploadCloud className="mr-1 inline h-3.5 w-3.5" /> Media uploads and structured visual section editing will be integrated in the next CMS phase.</p>
          </form>
        </section>
      </div>
    </AppPageShell>
  );
}
