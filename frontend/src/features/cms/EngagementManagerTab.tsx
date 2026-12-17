"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ENQUIRY_STATUSES,
  hasCmsPermission,
  type ClientPartnerDto,
  type ContactEnquiryDto,
  type FaqItemDto,
  type TestimonialDto,
} from "@skillbarter/shared";
import { api } from "../../services/api";
import { MediaPickerModal } from "../../components/cms/MediaPickerModal";
import { ImagePlus, Trash2 } from "lucide-react";

export function EnquiriesManagerTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [enquiries, setEnquiries] = useState<ContactEnquiryDto[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [replyById, setReplyById] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.cms.admin.listEnquiries(1, statusFilter, categoryFilter, search.trim() || undefined);
      setEnquiries(res.items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load enquiries");
    }
  }, [categoryFilter, search, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <input type="search" aria-label="Search enquiries" placeholder="Search name, email, or subject..." value={search} onChange={(e) => setSearch(e.target.value)} className="min-w-[200px] flex-1 rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26]" />
        <select aria-label="Filter enquiry status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26]">
          <option value="all">All Statuses</option>
          {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select aria-label="Filter enquiry category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-xl border bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26]">
          <option value="all">All Categories</option>
          {["general", "support", "partnerships", "enterprise", "press", "legal", "other"].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700">{error}</p>}
      {enquiries.length === 0 ? (
        <div className="rounded-2xl border bg-slate-50 p-10 text-center text-sm text-slate-500">No contact enquiries found.</div>
      ) : (
        enquiries.map((enq) => (
          <div key={enq.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold">{enq.subject}</h4>
                <p className="text-xs text-slate-500">{enq.name} ({enq.email}{enq.phone ? ` · ${enq.phone}` : ""}) · {enq.category}</p>
              </div>
              <select
                aria-label={`Status for ${enq.subject}`}
                value={enq.status}
                onChange={async (e) => {
                  await api.cms.admin.updateEnquiry(enq.id, { status: e.target.value });
                  onNotify("Enquiry status updated.");
                  await load();
                }}
                className="rounded-lg border bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-[#2b3442] dark:bg-[#10141c]"
              >
                {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <p className="text-xs leading-6 text-slate-700 dark:text-[#c3ccd7]">{enq.message}</p>
            {enq.internalNotes.length > 0 && (
              <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-xs dark:bg-[#10141c]">
                {enq.internalNotes.map((n, i) => <p key={i}><strong>{n.authorName}:</strong> {n.note}</p>)}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <input placeholder="Add internal note..." value={noteById[enq.id] || ""} onChange={(e) => setNoteById((p) => ({ ...p, [enq.id]: e.target.value }))} className="min-w-[180px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
              <button type="button" onClick={async () => { if (!noteById[enq.id]?.trim()) return; await api.cms.admin.updateEnquiry(enq.id, { note: noteById[enq.id] }); setNoteById((p) => ({ ...p, [enq.id]: "" })); onNotify("Internal note added."); await load(); }} className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Add Note</button>
            </div>
            <div className="flex flex-wrap gap-2">
              <input placeholder="Send email response (requires configured email provider)..." value={replyById[enq.id] || ""} onChange={(e) => setReplyById((p) => ({ ...p, [enq.id]: e.target.value }))} className="min-w-[220px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
              <button type="button" onClick={async () => { if (!replyById[enq.id]?.trim()) return; const r = await api.cms.admin.updateEnquiry(enq.id, { replyMessage: replyById[enq.id] }); setReplyById((p) => ({ ...p, [enq.id]: "" })); onNotify(r.replyEmailSent ? "Reply email sent." : "Reply recorded (email delivery unconfigured in this environment)."); await load(); }} className="rounded-lg bg-[#d31d24] px-3 py-1.5 text-xs font-semibold text-white">Send Reply</button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function ClientsTestimonialsFaqTab({
  userRole,
  onNotify,
}: {
  userRole: string;
  onNotify: (msg: string) => void;
}) {
  const canEdit = hasCmsPermission(userRole, "cms:content:edit");
  const canPublish = hasCmsPermission(userRole, "cms:content:publish");
  const canDelete = hasCmsPermission(userRole, "cms:content:delete");

  const [section, setSection] = useState<"clients" | "testimonials" | "faqs">("clients");
  const [clients, setClients] = useState<ClientPartnerDto[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialDto[]>([]);
  const [faqs, setFaqs] = useState<FaqItemDto[]>([]);
  const [mediaOpen, setMediaOpen] = useState(false);

  // Client form
  const [cName, setCName] = useState("");
  const [cSlug, setCSlug] = useState("");
  const [cType, setCType] = useState<ClientPartnerDto["entryType"]>("partner");
  const [cLogo, setCLogo] = useState("");
  const [cWeb, setCWeb] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cFeatured, setCFeatured] = useState(true);

  // FAQ form
  const [fQuestion, setFQuestion] = useState("");
  const [fAnswer, setFAnswer] = useState("");
  const [fCategory, setFCategory] = useState("General");
  const [fHome, setFHome] = useState(false);

  const loadAll = useCallback(async () => {
    const [cRes, tRes, fRes] = await Promise.all([
      api.cms.admin.listClients(),
      api.cms.admin.listTestimonials(),
      api.cms.admin.listFaqs(),
    ]);
    setClients(cRes.items);
    setTestimonials(tRes.items);
    setFaqs(fRes.items);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setSection("clients")} className={`rounded-xl px-4 py-2 text-xs font-semibold ${section === "clients" ? "bg-[#d31d24] text-white" : "border bg-white dark:border-[#2b3442] dark:bg-[#171c26]"}`}>Clients &amp; Partners ({clients.length})</button>
        <button type="button" onClick={() => setSection("testimonials")} className={`rounded-xl px-4 py-2 text-xs font-semibold ${section === "testimonials" ? "bg-[#d31d24] text-white" : "border bg-white dark:border-[#2b3442] dark:bg-[#171c26]"}`}>Testimonials Moderation ({testimonials.length})</button>
        <button type="button" onClick={() => setSection("faqs")} className={`rounded-xl px-4 py-2 text-xs font-semibold ${section === "faqs" ? "bg-[#d31d24] text-white" : "border bg-white dark:border-[#2b3442] dark:bg-[#171c26]"}`}>FAQs ({faqs.length})</button>
      </div>

      {section === "clients" && (
        <div className="space-y-5">
          {canEdit && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.cms.admin.createClient({
                  name: cName.trim(),
                  slug: cSlug.trim().toLowerCase(),
                  entryType: cType,
                  logoUrl: cLogo.trim(),
                  websiteUrl: cWeb.trim(),
                  description: cDesc.trim(),
                  collaborationDetails: "",
                  caseStudySummary: "",
                  caseStudyUrl: "",
                  category: "Ecosystem",
                  featuredOnHome: cFeatured,
                  order: clients.length + 1,
                });
                setCName("");
                setCSlug("");
                setCLogo("");
                setCWeb("");
                setCDesc("");
                onNotify("Partner added as Draft (requires Publish before public display).");
                await loadAll();
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2b3442] dark:bg-[#171c26]"
            >
              <h4 className="text-xs font-bold uppercase text-slate-500">Add Approved Client / Partner</h4>
              <div className="grid gap-3 sm:grid-cols-3">
                <input required placeholder="Organization Name" value={cName} onChange={(e) => { setCName(e.target.value); setCSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")); }} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <input required placeholder="Slug" value={cSlug} onChange={(e) => setCSlug(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <select value={cType} onChange={(e) => setCType(e.target.value as ClientPartnerDto["entryType"])} className="rounded-xl border bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]">
                  <option value="partner">Business Partner</option>
                  <option value="client">Client</option>
                  <option value="strategic_alliance">Strategic Alliance</option>
                  <option value="technology_partner">Technology Partner</option>
                </select>
                <div className="flex gap-2">
                  <input placeholder="Logo URL" value={cLogo} onChange={(e) => setCLogo(e.target.value)} className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                  <button type="button" onClick={() => setMediaOpen(true)} className="rounded-xl border px-2.5 text-xs font-semibold"><ImagePlus className="h-3.5 w-3.5" /></button>
                </div>
                <input placeholder="Website URL" value={cWeb} onChange={(e) => setCWeb(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <label className="inline-flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={cFeatured} onChange={(e) => setCFeatured(e.target.checked)} /> Feature on Home</label>
              </div>
              <textarea required rows={2} placeholder="Collaboration description..." value={cDesc} onChange={(e) => setCDesc(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
              <button type="submit" className="rounded-xl bg-[#d31d24] px-4 py-2 text-xs font-semibold text-white">Save Draft Partner</button>
            </form>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            {clients.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#2b3442] dark:bg-[#171c26]">
                <div>
                  <p className="text-sm font-bold">{item.name} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px]">{item.status}</span></p>
                  <p className="text-xs text-slate-500">{item.entryType} · {item.description}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {canPublish && (
                    <button type="button" onClick={async () => { await api.cms.admin.publishClient(item.id, item.status === "PUBLISHED" ? "unpublish" : "publish"); await api.cms.admin.revalidate(["/", "/clients"]); await loadAll(); }} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                      {item.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" onClick={async () => { await api.cms.admin.deleteClient(item.id); await loadAll(); }} aria-label={`Delete ${item.name}`} className="rounded-lg border border-rose-200 p-1.5 text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === "testimonials" && (
        <div className="space-y-3">
          {testimonials.length === 0 ? (
            <div className="rounded-2xl border bg-slate-50 p-10 text-center text-sm text-slate-500">No submitted testimonials yet.</div>
          ) : (
            testimonials.map((t) => (
              <div key={t.id} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#2b3442] dark:bg-[#171c26]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">{t.authorName} ({t.authorRole}) · {t.rating}/5 ★</p>
                    <p className="text-xs text-slate-500">Status: {t.status} · Homepage: {t.showOnHomepage ? "Yes" : "No"}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {canPublish && (
                      <>
                        <button type="button" onClick={async () => { await api.cms.admin.updateTestimonial(t.id, { status: "APPROVED" }); await api.cms.admin.revalidate(["/", "/testimonials"]); onNotify("Testimonial approved."); await loadAll(); }} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white">Approve</button>
                        <button type="button" onClick={async () => { await api.cms.admin.updateTestimonial(t.id, { showOnHomepage: !t.showOnHomepage }); await api.cms.admin.revalidate(["/", "/testimonials"]); await loadAll(); }} className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold">{t.showOnHomepage ? "Remove from Home" : "Show on Home"}</button>
                        <button type="button" onClick={async () => { await api.cms.admin.updateTestimonial(t.id, { status: "REJECTED" }); await api.cms.admin.revalidate(["/", "/testimonials"]); await loadAll(); }} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">Reject</button>
                      </>
                    )}
                    {canDelete && (
                      <button type="button" onClick={async () => { await api.cms.admin.deleteTestimonial(t.id); await loadAll(); }} aria-label={`Delete testimonial by ${t.authorName}`} className="rounded-lg border border-rose-200 p-1.5 text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                    )}
                  </div>
                </div>
                <p className="text-xs italic text-slate-700 dark:text-[#c3ccd7]">&ldquo;{t.quote}&rdquo;</p>
              </div>
            ))
          )}
        </div>
      )}

      {section === "faqs" && (
        <div className="space-y-5">
          {canEdit && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.cms.admin.createFaq({
                  question: fQuestion.trim(),
                  answer: fAnswer.trim(),
                  category: fCategory.trim(),
                  relatedLinks: [],
                  order: faqs.length + 1,
                  showOnHome: fHome,
                });
                setFQuestion("");
                setFAnswer("");
                onNotify("FAQ saved as Draft.");
                await loadAll();
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2b3442] dark:bg-[#171c26]"
            >
              <h4 className="text-xs font-bold uppercase text-slate-500">Add FAQ Item</h4>
              <div className="grid gap-3 sm:grid-cols-3">
                <input required placeholder="Question" value={fQuestion} onChange={(e) => setFQuestion(e.target.value)} className="sm:col-span-2 rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <input required placeholder="Category (e.g. Account)" value={fCategory} onChange={(e) => setFCategory(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>
              <textarea required rows={3} placeholder="Clear answer..." value={fAnswer} onChange={(e) => setFAnswer(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={fHome} onChange={(e) => setFHome(e.target.checked)} /> Show on Homepage</label>
                <button type="submit" className="rounded-xl bg-[#d31d24] px-4 py-2 text-xs font-semibold text-white">Create Draft FAQ</button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {faqs.map((f) => (
              <div key={f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#2b3442] dark:bg-[#171c26]">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold">{f.question} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px]">{f.status}</span></p>
                  <p className="mt-1 text-xs text-slate-500">{f.category} {f.showOnHome ? "· Homepage" : ""}</p>
                </div>
                <div className="flex gap-1.5">
                  {canPublish && (
                    <button type="button" onClick={async () => { await api.cms.admin.publishFaq(f.id, f.status === "PUBLISHED" ? "unpublish" : "publish"); await api.cms.admin.revalidate(["/", "/faq", "/support/faq"]); await loadAll(); }} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                      {f.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" onClick={async () => { await api.cms.admin.deleteFaq(f.id); await loadAll(); }} aria-label="Delete FAQ" className="rounded-lg border border-rose-200 p-1.5 text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <MediaPickerModal open={mediaOpen} onClose={() => setMediaOpen(false)} kindFilter="image" onSelect={(asset) => setCLogo(asset.url)} />
    </div>
  );
}
