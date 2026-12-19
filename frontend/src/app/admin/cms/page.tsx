"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  getRoleLabel,
  hasCmsPermission,
  isCmsAdminRole,
  type CmsDashboardSummaryDto,
} from "@skillbarter/shared";
import { useAuth } from "../../../context/AuthContext";
import { api } from "../../../services/api";
import { AppPageShell } from "../../../components/ui/AppPageShell";
import { PageBuilderTab } from "../../../features/cms/PageBuilderTab";
import { BlogManagerTab } from "../../../features/cms/BlogManagerTab";
import { ServicesManagerTab } from "../../../features/cms/ServicesManagerTab";
import { MediaManagerTab } from "../../../features/cms/MediaManagerTab";
import { CareersManagerTab } from "../../../features/cms/CareersManagerTab";
import { ClientsTestimonialsFaqTab, EnquiriesManagerTab } from "../../../features/cms/EngagementManagerTab";
import { LayoutDashboard, ShieldCheck } from "lucide-react";

type CmsTabKey =
  | "dashboard"
  | "pages"
  | "blog"
  | "services"
  | "media"
  | "careers"
  | "enquiries"
  | "community_cms"
  | "audit";

function AdminCmsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const [tab, setTab] = useState<CmsTabKey>("dashboard");
  const [summary, setSummary] = useState<CmsDashboardSummaryDto | null>(null);
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, string>>>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const [dashRes, auditRes] = await Promise.allSettled([
        api.cms.admin.dashboard(),
        api.cms.admin.auditLogs(1),
      ]);
      if (dashRes.status === "fulfilled") {
        setSummary(dashRes.value.summary);
        setDashboardError(null);
      } else {
        setDashboardError("We couldn't load the CMS overview. Check your connection and try again.");
      }
      if (auditRes.status === "fulfilled") setAuditLogs(auditRes.value.items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const requested = searchParams.get("tab") as CmsTabKey | null;
    if (requested) setTab(requested);
  }, [searchParams]);

  useEffect(() => {
    if (!authLoading) {
      if (!user || !isCmsAdminRole(user.role)) {
        router.push("/dashboard");
        return;
      }
      void loadDashboard();
    }
  }, [authLoading, loadDashboard, router, user]);

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 4500);
  };

  if (authLoading || loading || !user || !isCmsAdminRole(user.role)) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading Website CMS workspace...</div>;
  }

  const allTabs: Array<{ key: CmsTabKey; label: string; visible: boolean }> = [
    { key: "dashboard", label: "CMS Overview", visible: hasCmsPermission(user.role, "cms:dashboard") },
    {
      key: "pages",
      label: "Pages & Legal",
      visible: hasCmsPermission(user.role, "cms:content:edit") || hasCmsPermission(user.role, "cms:content:publish"),
    },
    {
      key: "blog",
      label: "Blog",
      visible: hasCmsPermission(user.role, "cms:content:edit") || hasCmsPermission(user.role, "cms:content:publish"),
    },
    {
      key: "services",
      label: "Services",
      visible: hasCmsPermission(user.role, "cms:content:edit") || hasCmsPermission(user.role, "cms:content:publish"),
    },
    { key: "media", label: "Media Library", visible: hasCmsPermission(user.role, "cms:media:manage") },
    { key: "careers", label: "Careers & Applicants", visible: hasCmsPermission(user.role, "cms:careers:manage") },
    { key: "enquiries", label: "Contact Enquiries", visible: hasCmsPermission(user.role, "cms:enquiries:manage") },
    {
      key: "community_cms",
      label: "Clients, Reviews & FAQs",
      visible:
        hasCmsPermission(user.role, "cms:content:edit") ||
        hasCmsPermission(user.role, "cms:content:publish") ||
        hasCmsPermission(user.role, "cms:moderation:manage"),
    },
    { key: "audit", label: "CMS Audit", visible: hasCmsPermission(user.role, "cms:audit:view") },
  ];
  const tabs = allTabs.filter((t) => t.visible);

  return (
    <AppPageShell
      eyebrow={`Website CMS · ${getRoleLabel(user.role)}`}
      icon={<LayoutDashboard aria-hidden="true" className="h-3.5 w-3.5" />}
      title="Dynamic Website Content Management"
      description="Manage all 10 SkillBarter pages, visual blocks, media library, blog articles, careers, enquiries, partners, testimonials, FAQs, and legal documents."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {["admin", "owner"].includes(user.role) && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> User Governance
            </Link>
          )}
          <Link
            href="/"
            target="_blank"
            className="rounded-xl bg-[#d31d24] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b71920]"
          >
            View Live Website
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {notice && (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
            {notice}
          </div>
        )}

        {tab === "dashboard" && dashboardError && !summary && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
          >
            <p>{dashboardError}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadDashboard();
              }}
              className="self-start rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 sm:self-auto"
            >
              Retry
            </button>
          </div>
        )}

        <nav
          aria-label="CMS sections"
          className="flex max-w-full flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
        >
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              aria-pressed={tab === item.key}
              className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#171c26] ${
                tab === item.key
                  ? "bg-[#d31d24] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2b3442] dark:bg-[#171c26] dark:text-[#c3ccd7]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {tab === "dashboard" && summary && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
              {[
                ["Total Pages", summary.totalPages],
                ["Published Pages", summary.publishedPages],
                ["Draft / Review", summary.draftPages],
                ["Scheduled", summary.scheduledPages],
                ["Archived", summary.archivedPages],
                ["Blog Articles", summary.totalBlogPosts],
                ["Open Vacancies", summary.activeJobs],
                ["Job Applications", summary.totalApplications],
                ["Pending Enquiries", summary.pendingEnquiries],
                ["Pending Reviews", summary.pendingTestimonials],
              ].map(([label, val]) => (
                <div key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
                  <span className="block text-2xl font-extrabold text-slate-900 dark:text-[#f2f5f8]">{val}</span>
                  <span className="text-xs text-slate-500 dark:text-[#aab4c2]">{label}</span>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2b3442] dark:bg-[#171c26]">
                <h3 className="text-sm font-bold">Recently Updated Content</h3>
                <div className="mt-3 space-y-2">
                  {summary.recentlyUpdated.map((item) => (
                    <div key={item.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs dark:border-[#2b3442]">
                      <div>
                        <p className="font-bold">{item.title}</p>
                        <p className="text-[11px] text-slate-500">{item.entityType} · {item.status}</p>
                      </div>
                      <time className="text-[11px] text-slate-400">{new Date(item.updatedAt).toLocaleDateString()}</time>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2b3442] dark:bg-[#171c26]">
                <h3 className="text-sm font-bold">Recent CMS Activity</h3>
                <div className="mt-3 space-y-2">
                  {summary.recentActivity.length === 0 ? (
                    <p className="text-xs text-slate-500">No CMS changes recorded yet.</p>
                  ) : (
                    summary.recentActivity.map((log) => (
                      <div key={log.id} className="rounded-xl border border-slate-100 p-3 text-xs dark:border-[#2b3442]">
                        <p className="font-bold">{log.summary}</p>
                        <p className="mt-1 text-[11px] text-slate-500">{log.actorName} · {new Date(log.timestamp).toLocaleString()}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "pages" && <PageBuilderTab userRole={user.role} onNotify={notify} />}
        {tab === "blog" && <BlogManagerTab userRole={user.role} onNotify={notify} />}
        {tab === "services" && <ServicesManagerTab userRole={user.role} onNotify={notify} />}
        {tab === "media" && <MediaManagerTab onNotify={notify} />}
        {tab === "careers" && <CareersManagerTab onNotify={notify} />}
        {tab === "enquiries" && <EnquiriesManagerTab onNotify={notify} />}
        {tab === "community_cms" && <ClientsTestimonialsFaqTab userRole={user.role} onNotify={notify} />}
        {tab === "audit" && (
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2b3442] dark:bg-[#171c26]">
            <h3 className="text-sm font-bold">CMS Governance Audit Trail</h3>
            {auditLogs.length === 0 ? (
              <p className="py-6 text-xs text-slate-500">No CMS audit events yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2.5 text-xs dark:border-[#2b3442]">
                  <div>
                    <span className="font-bold">{log.actorName}</span> ({log.actorRole}) · {log.summary}
                  </div>
                  <time className="text-[11px] text-slate-400">{new Date(log.timestamp || "").toLocaleString()}</time>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </AppPageShell>
  );
}

export default function AdminCmsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading Website CMS workspace...</div>}>
      <AdminCmsContent />
    </Suspense>
  );
}
