"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  CircleHelp,
  FileImage,
  FileText,
  FolderKanban,
  Globe2,
  LayoutDashboard,
  Menu,
  MessageSquareQuote,
  Plus,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

type ModuleKey =
  | "pages"
  | "sections"
  | "media"
  | "blog"
  | "careers"
  | "applications"
  | "partners"
  | "testimonials"
  | "faq"
  | "legal";

type ContentStatus = "Published" | "Draft" | "New" | "Reviewing" | "Shortlisted" | "Closed";

type CmsRecord = {
  id: string;
  module: ModuleKey;
  title: string;
  summary: string;
  meta: string;
  status: ContentStatus;
  updatedAt: string;
};

type ModuleConfig = {
  label: string;
  description: string;
  noun: string;
  metaLabel: string;
  metaPlaceholder: string;
  summaryLabel: string;
  icon: typeof FileText;
};

const STORAGE_KEY = "skillbarter-cms-demo-v1";

const MODULES: Record<ModuleKey, ModuleConfig> = {
  pages: { label: "Pages", description: "Manage the pages that make up your public website.", noun: "page", metaLabel: "Page path", metaPlaceholder: "/about", summaryLabel: "Page description", icon: FileText },
  sections: { label: "Sections & content", description: "Edit reusable sections, banners, and content blocks.", noun: "section", metaLabel: "Page", metaPlaceholder: "Home page", summaryLabel: "Section content", icon: FolderKanban },
  media: { label: "Media library", description: "Organize images, banners, and video links for the website.", noun: "media item", metaLabel: "Asset URL", metaPlaceholder: "https://example.com/image.jpg", summaryLabel: "Alt text or caption", icon: FileImage },
  blog: { label: "Blog & insights", description: "Create articles and manage their publishing status.", noun: "article", metaLabel: "Author or category", metaPlaceholder: "Community", summaryLabel: "Article excerpt", icon: FileText },
  careers: { label: "Careers", description: "Manage published roles and upcoming opportunities.", noun: "job opening", metaLabel: "Location and type", metaPlaceholder: "Remote · Full-time", summaryLabel: "Role description", icon: BriefcaseBusiness },
  applications: { label: "Job applications", description: "Review incoming applications and update their status.", noun: "application", metaLabel: "Role applied for", metaPlaceholder: "Product Designer", summaryLabel: "Applicant note", icon: Users },
  partners: { label: "Clients & partners", description: "Manage partner profiles and public directory visibility.", noun: "partner", metaLabel: "Website or category", metaPlaceholder: "example.com · Community", summaryLabel: "Partner description", icon: Globe2 },
  testimonials: { label: "Testimonials", description: "Review and publish member stories and reviews.", noun: "testimonial", metaLabel: "Name and role", metaPlaceholder: "Alex · Designer", summaryLabel: "Member story", icon: MessageSquareQuote },
  faq: { label: "FAQs", description: "Keep common questions and answers up to date.", noun: "FAQ", metaLabel: "Topic", metaPlaceholder: "Getting started", summaryLabel: "Answer", icon: CircleHelp },
  legal: { label: "Privacy & terms", description: "Manage legal documents and the date they were last revised.", noun: "document", metaLabel: "Document type", metaPlaceholder: "Privacy policy", summaryLabel: "Document content", icon: ShieldCheck },
};

const NAV_ITEMS: { key: ModuleKey; icon: ModuleConfig["icon"] }[] = [
  { key: "pages", icon: FileText },
  { key: "sections", icon: FolderKanban },
  { key: "media", icon: FileImage },
  { key: "blog", icon: FileText },
  { key: "careers", icon: BriefcaseBusiness },
  { key: "applications", icon: Users },
  { key: "partners", icon: Globe2 },
  { key: "testimonials", icon: MessageSquareQuote },
  { key: "faq", icon: CircleHelp },
  { key: "legal", icon: ShieldCheck },
];

const seedRecords: CmsRecord[] = [
  { id: "page-home", module: "pages", title: "Home", summary: "Welcome visitors and introduce the SkillBarter community.", meta: "/", status: "Published", updatedAt: "2026-12-16T10:00:00.000Z" },
  { id: "page-about", module: "pages", title: "About us", summary: "Our mission, values, and approach to peer learning.", meta: "/about", status: "Published", updatedAt: "2026-12-15T10:00:00.000Z" },
  { id: "page-contact", module: "pages", title: "Contact", summary: "Ways to reach the SkillBarter team.", meta: "/contact", status: "Draft", updatedAt: "2026-12-14T10:00:00.000Z" },
  { id: "section-hero", module: "sections", title: "Home hero", summary: "Teach what you know. Learn what you love.", meta: "Home page", status: "Published", updatedAt: "2026-12-16T10:00:00.000Z" },
  { id: "section-banner", module: "sections", title: "Community callout", summary: "Join the community and find your next learning partner.", meta: "Services page", status: "Draft", updatedAt: "2026-12-12T10:00:00.000Z" },
  { id: "media-cover", module: "media", title: "Community cover", summary: "People sharing ideas around a table.", meta: "https://images.example.com/community.jpg", status: "Published", updatedAt: "2026-12-11T10:00:00.000Z" },
  { id: "blog-learning", module: "blog", title: "The value of learning together", summary: "A few ways peer learning helps people make lasting progress.", meta: "Community · Editorial", status: "Published", updatedAt: "2026-12-10T10:00:00.000Z" },
  { id: "career-community", module: "careers", title: "Community Partnerships Lead", summary: "Help build welcoming learning communities.", meta: "Remote · Full-time", status: "Published", updatedAt: "2026-12-09T10:00:00.000Z" },
  { id: "application-rohan", module: "applications", title: "Rohan Mehta", summary: "I’m excited to help grow accessible learning communities.", meta: "Community Partnerships Lead", status: "New", updatedAt: "2026-12-17T09:30:00.000Z" },
  { id: "partner-open-skills", module: "partners", title: "Open Skills Collective", summary: "Community-led opportunities to learn and share.", meta: "openskills.org · Learning partner", status: "Published", updatedAt: "2026-12-08T10:00:00.000Z" },
  { id: "quote-mira", module: "testimonials", title: "Mira S.", summary: "Learning felt less intimidating when we worked toward one small goal together.", meta: "Member · Learner", status: "Draft", updatedAt: "2026-12-07T10:00:00.000Z" },
  { id: "faq-start", module: "faq", title: "What is SkillBarter?", summary: "A community for reciprocal learning: share a skill and connect with someone who can teach you another.", meta: "Getting started", status: "Published", updatedAt: "2026-12-06T10:00:00.000Z" },
  { id: "legal-privacy", module: "legal", title: "Privacy policy", summary: "How information is collected, used, and protected.", meta: "Privacy policy", status: "Published", updatedAt: "2026-12-05T10:00:00.000Z" },
  { id: "legal-terms", module: "legal", title: "Terms of service", summary: "Expectations and terms for using SkillBarter.", meta: "Terms of service", status: "Draft", updatedAt: "2026-12-05T10:00:00.000Z" },
];

function moduleHref(key: ModuleKey) {
  return `/admin/cms/${key}`;
}

function statusStyle(status: ContentStatus) {
  if (status === "Published" || status === "Shortlisted") return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
  if (status === "New") return "bg-blue-50 text-blue-700 ring-blue-600/20";
  if (status === "Reviewing") return "bg-amber-50 text-amber-700 ring-amber-600/20";
  if (status === "Closed") return "bg-slate-100 text-slate-600 ring-slate-500/20";
  return "bg-slate-100 text-slate-600 ring-slate-500/20";
}

function displayDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export function CmsWorkspace() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [records, setRecords] = useState<CmsRecord[]>(seedRecords);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [editing, setEditing] = useState<CmsRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [preview, setPreview] = useState<CmsRecord | null>(null);
  const [form, setForm] = useState({ title: "", summary: "", meta: "", status: "Draft" as ContentStatus });
  const [isAdmin, setIsAdmin] = useState(false);

  const tail = pathname.split("/").filter(Boolean).at(-1) ?? "cms";
  const selectedModule: ModuleKey | null = tail in MODULES ? tail as ModuleKey : null;
  const isDashboard = !selectedModule;
  const config = selectedModule ? MODULES[selectedModule] : null;
  const currentRecords = useMemo(
    () => selectedModule ? records.filter((record) => record.module === selectedModule) : records,
    [records, selectedModule],
  );
  const filteredRecords = useMemo(() => currentRecords.filter((record) =>
    `${record.title} ${record.summary} ${record.meta}`.toLowerCase().includes(search.toLowerCase()),
  ), [currentRecords, search]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "admin") {
      router.replace("/dashboard");
      return;
    }
    setIsAdmin(true);
  }, [authLoading, router, user]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (!Array.isArray(parsed)) throw new Error("Saved CMS content has an invalid format.");
        setRecords(parsed as CmsRecord[]);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load saved CMS content.");
    } finally {
      setReady(true);
    }
  }, []);

  function persist(next: CmsRecord[]) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setRecords(next);
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? `Could not save your changes: ${caught.message}` : "Could not save your changes.");
    }
  }

  function openCreate() {
    setEditing(null);
    setForm({ title: "", summary: "", meta: "", status: "Draft" });
    setCreating(true);
  }

  function openEdit(record: CmsRecord) {
    setEditing(record);
    setForm({ title: record.title, summary: record.summary, meta: record.meta, status: record.status });
    setCreating(false);
  }

  function closeEditor() {
    setEditing(null);
    setCreating(false);
  }

  function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedModule) return;
    const now = new Date().toISOString();
    const next = creating
      ? [{ id: `${selectedModule}-${Date.now()}`, module: selectedModule, ...form, updatedAt: now }, ...records]
      : records.map((record) => record.id === editing?.id ? { ...record, ...form, updatedAt: now } : record);
    persist(next);
    closeEditor();
  }

  function deleteRecord(record: CmsRecord) {
    if (!window.confirm(`Delete "${record.title}"? This cannot be undone.`)) return;
    persist(records.filter((item) => item.id !== record.id));
  }

  function updateStatus(record: CmsRecord, status: ContentStatus) {
    persist(records.map((item) => item.id === record.id ? { ...item, status, updatedAt: new Date().toISOString() } : item));
  }

  if (authLoading || !ready || !isAdmin) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f7f7f5] text-sm text-slate-500" role="status">Loading content workspace…</div>;
  }

  const publishedCount = records.filter((record) => record.status === "Published").length;
  const draftCount = records.filter((record) => record.status === "Draft").length;
  const applicationCount = records.filter((record) => record.module === "applications" && !["Closed", "Shortlisted"].includes(record.status)).length;
  const totalCount = records.length;
  const recentRecords = [...records].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-slate-900">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setMobileNavOpen((open) => !open)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" aria-label="Toggle CMS navigation" aria-expanded={mobileNavOpen}><Menu className="h-5 w-5" /></button>
          <Link href="/admin/cms" className="flex items-center gap-2 font-bold tracking-tight text-[#17233b]"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d31d24] text-white"><LayoutDashboard className="h-4 w-4" /></span><span>SkillBarter <span className="font-medium text-slate-400">/ CMS</span></span></Link>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <span className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" />Demo workspace</span>
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"><ArrowUpRight className="h-4 w-4" /><span className="hidden sm:inline">View website</span></Link>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700" aria-label={user?.displayName}>{user?.displayName?.slice(0, 1).toUpperCase() ?? "A"}</span>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        <aside className={`fixed inset-x-0 top-16 z-20 max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-slate-200 bg-white p-3 md:sticky md:top-16 md:block md:h-[calc(100vh-4rem)] md:w-64 md:shrink-0 md:border-b-0 md:border-r md:p-4 ${mobileNavOpen ? "block" : "hidden"}`}>
          <Link href="/admin/cms" onClick={() => setMobileNavOpen(false)} className={`mb-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${isDashboard ? "bg-red-50 text-[#b71920]" : "text-slate-600 hover:bg-slate-50"}`}><BarChart3 className="h-4 w-4" />Overview</Link>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Website</p>
          <nav aria-label="CMS sections" className="grid gap-1 sm:grid-cols-2 md:grid-cols-1">
            {NAV_ITEMS.map(({ key, icon: Icon }) => (
              <Link key={key} href={moduleHref(key)} onClick={() => setMobileNavOpen(false)} aria-current={selectedModule === key ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${selectedModule === key ? "bg-red-50 font-semibold text-[#b71920]" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
                <Icon className="h-4 w-4 shrink-0" />{MODULES[key].label}
              </Link>
            ))}
          </nav>
          <div className="mt-6 border-t border-slate-100 pt-4"><Link href="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"><ArrowLeft className="h-4 w-4" />Platform admin</Link></div>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-9">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#b71920]">{isDashboard ? "Content operations" : "Website management"}</p>
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#17233b] sm:text-3xl">{isDashboard ? "Content overview" : config?.label}</h1>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">{isDashboard ? "Manage website content, review updates, and keep everything in sync." : config?.description}</p>
              </div>
              <div className="flex gap-2">
                <Link href="/admin" className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex">Admin portal</Link>
                {!isDashboard && selectedModule !== "applications" && <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-[#d31d24] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2"><Plus className="h-4 w-4" /><span>Add {config?.noun}</span></button>}
              </div>
            </div>

            {error && <div role="alert" className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X className="h-4 w-4" /></button></div>}
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-950">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 text-[11px] font-bold">i</span>
              <p><strong>Frontend demo:</strong> edits are saved in this browser only. CMS backend APIs are not available yet; publishing here does not update the public website.</p>
            </div>

            {isDashboard ? (
              <div className="space-y-6">
                <section aria-label="Content statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    { label: "Content items", value: totalCount, sub: "Across all sections", icon: FolderKanban, tint: "bg-blue-50 text-blue-700" },
                    { label: "Published", value: publishedCount, sub: "Live status in this demo", icon: Globe2, tint: "bg-emerald-50 text-emerald-700" },
                    { label: "Drafts", value: draftCount, sub: "Still being worked on", icon: FileText, tint: "bg-amber-50 text-amber-700" },
                    { label: "Open applications", value: applicationCount, sub: "Need a review", icon: Users, tint: "bg-violet-50 text-violet-700" },
                  ].map(({ label, value, sub, icon: Icon, tint }) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">{label}</span><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tint}`}><Icon className="h-4 w-4" /></span></div><p className="mt-4 text-3xl font-extrabold tracking-tight text-[#17233b]">{value}</p><p className="mt-1 text-xs text-slate-500">{sub}</p></article>)}
                </section>
                <div className="grid gap-6 xl:grid-cols-[1.4fr_.8fr]">
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex items-center justify-between gap-3"><div><h2 className="font-bold text-[#17233b]">Recently updated</h2><p className="mt-1 text-xs text-slate-500">Latest content changes across the CMS</p></div><span className="rounded-lg bg-slate-50 p-2 text-slate-500"><BarChart3 className="h-4 w-4" /></span></div>
                    <div className="mt-5 divide-y divide-slate-100">
                      {recentRecords.map((record) => <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><Link href={moduleHref(record.module)} className="block truncate text-sm font-semibold text-slate-800 hover:text-[#b71920]">{record.title}</Link><p className="mt-1 text-xs text-slate-500">{MODULES[record.module].label} · {displayDate(record.updatedAt)}</p></div><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${statusStyle(record.status)}`}>{record.status}</span></div>)}
                    </div>
                  </section>
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex items-center justify-between"><div><h2 className="font-bold text-[#17233b]">Manage your site</h2><p className="mt-1 text-xs text-slate-500">Jump into a content area</p></div><ChevronDown className="h-4 w-4 -rotate-90 text-slate-400" /></div>
                    <div className="mt-4 space-y-2">{NAV_ITEMS.slice(0, 5).map(({ key, icon: Icon }) => <Link key={key} href={moduleHref(key)} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-3 text-sm font-medium text-slate-700 hover:border-red-100 hover:bg-red-50/50 hover:text-[#b71920]"><span className="flex items-center gap-3"><Icon className="h-4 w-4" />{MODULES[key].label}</span><ArrowUpRight className="h-4 w-4" /></Link>)}</div>
                    <Link href="/admin/cms/pages" className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100">View all sections <ArrowUpRight className="h-4 w-4" /></Link>
                  </section>
                </div>
              </div>
            ) : (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div><h2 className="font-bold text-[#17233b]">{config?.label}</h2><p className="mt-1 text-xs text-slate-500">{currentRecords.length} {currentRecords.length === 1 ? config?.noun : `${config?.noun}s`} total</p></div>
                  <label className="relative block w-full sm:max-w-xs"><span className="sr-only">Search {config?.label}</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${config?.label.toLowerCase()}…`} className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#d31d24] focus:ring-2 focus:ring-red-100" /></label>
                </div>
                {filteredRecords.length ? <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500"><tr><th scope="col" className="px-5 py-3">Title</th><th scope="col" className="px-5 py-3">{config?.metaLabel}</th><th scope="col" className="px-5 py-3">Status</th><th scope="col" className="px-5 py-3">Last updated</th><th scope="col" className="px-5 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredRecords.map((record) => <tr key={record.id} className="hover:bg-slate-50/60"><td className="max-w-sm px-5 py-4"><p className="truncate font-semibold text-slate-800">{record.title}</p><p className="mt-1 truncate text-xs text-slate-500">{record.summary}</p></td><td className="max-w-xs truncate px-5 py-4 text-slate-600">{record.meta || "—"}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${statusStyle(record.status)}`}>{record.status}</span></td><td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{displayDate(record.updatedAt)}</td><td className="px-5 py-4"><div className="flex justify-end gap-1.5"><button type="button" onClick={() => setPreview(record)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100">Preview</button>{selectedModule !== "applications" && <button type="button" onClick={() => updateStatus(record, record.status === "Published" ? "Draft" : "Published")} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#b71920] hover:bg-red-50">{record.status === "Published" ? "Unpublish" : "Publish"}</button>}<button type="button" onClick={() => openEdit(record)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100">Edit</button><button type="button" onClick={() => deleteRecord(record)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">Delete</button></div></td></tr>)}</tbody></table></div> : <div className="px-6 py-16 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Search className="h-5 w-5" /></span><h3 className="mt-4 font-bold text-[#17233b]">{search ? "No matching content" : "Nothing here yet"}</h3><p className="mt-1 text-sm text-slate-500">{search ? "Try a different search term." : `Create your first ${config?.noun} to get started.`}</p>{!search && selectedModule !== "applications" && <button type="button" onClick={openCreate} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#d31d24] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#b71920]"><Plus className="h-4 w-4" />Add {config?.noun}</button>}</div>}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-500 sm:px-5"><span>Changes are saved in this browser</span><span>{filteredRecords.length} shown</span></div>
              </section>
            )}
          </div>
        </main>
      </div>

      {(creating || editing) && config && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeEditor(); }}><section role="dialog" aria-modal="true" aria-labelledby="editor-title" className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-[#b71920]">{creating ? "New content" : "Edit content"}</p><h2 id="editor-title" className="mt-1 text-xl font-bold text-[#17233b]">{creating ? `Add ${config.noun}` : `Edit ${config.noun}`}</h2></div><button type="button" onClick={closeEditor} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close editor"><X className="h-5 w-5" /></button></div><form onSubmit={saveRecord} className="mt-6 space-y-4"><label className="block text-sm font-semibold text-slate-700">Title<input required autoFocus value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#d31d24] focus:ring-2 focus:ring-red-100" /></label><label className="block text-sm font-semibold text-slate-700">{config.summaryLabel}<textarea required rows={4} value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} className="mt-1.5 block w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#d31d24] focus:ring-2 focus:ring-red-100" /></label><label className="block text-sm font-semibold text-slate-700">{config.metaLabel}<input value={form.meta} onChange={(event) => setForm({ ...form, meta: event.target.value })} placeholder={config.metaPlaceholder} className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#d31d24] focus:ring-2 focus:ring-red-100" /></label><label className="block text-sm font-semibold text-slate-700">Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as ContentStatus })} className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-[#d31d24] focus:ring-2 focus:ring-red-100"><option value="Draft">Draft</option><option value="Published">Published</option></select></label><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={closeEditor} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button><button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#d31d24] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#b71920]"><Check className="h-4 w-4" />{creating ? "Create item" : "Save changes"}</button></div></form></section></div>}

      {preview && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(null); }}><section role="dialog" aria-modal="true" aria-labelledby="preview-title" className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 px-6 py-4"><div><p className="text-[10px] font-bold uppercase tracking-widest text-[#b71920]">Content preview · demo only</p><p className="mt-1 text-xs text-slate-500">{MODULES[preview.module].label} · {preview.status}</p></div><button type="button" onClick={() => setPreview(null)} aria-label="Close preview" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div><article className="p-7 sm:p-10"><p className="text-xs font-bold uppercase tracking-widest text-[#b71920]">{preview.meta || MODULES[preview.module].label}</p><h2 id="preview-title" className="mt-3 text-3xl font-extrabold tracking-tight text-[#17233b]">{preview.title}</h2><p className="mt-5 whitespace-pre-wrap text-base leading-7 text-slate-600">{preview.summary}</p><p className="mt-8 border-t border-slate-100 pt-4 text-xs text-slate-400">Last updated {displayDate(preview.updatedAt)} · This preview is not published to the public site.</p></article></section></div>}
    </div>
  );
}
