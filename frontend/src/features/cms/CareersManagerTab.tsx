"use client";

import React, { useCallback, useEffect, useState } from "react";
import { JOB_APPLICATION_STATUSES, type CareerDto, type JobApplicationDto } from "@skillbarter/shared";
import { api } from "../../services/api";
import { Download, Plus, Trash2 } from "lucide-react";

export function CareersManagerTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [subTab, setSubTab] = useState<"jobs" | "applications">("jobs");
  const [careers, setCareers] = useState<CareerDto[]>([]);
  const [applications, setApplications] = useState<JobApplicationDto[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [filterCareerId, setFilterCareerId] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchApps, setSearchApps] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Job editor fields
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [department, setDepartment] = useState("Engineering");
  const [location, setLocation] = useState("Remote / Hybrid");
  const [employmentType, setEmploymentType] = useState<CareerDto["employmentType"]>("full_time");
  const [experienceLevel, setExperienceLevel] = useState("Mid-Level");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [requirementsText, setRequirementsText] = useState("");
  const [responsibilitiesText, setResponsibilitiesText] = useState("");
  const [benefitsText, setBenefitsText] = useState("");
  const [salaryRange, setSalaryRange] = useState("");
  const [deadline, setDeadline] = useState("");

  // Selected application note editor
  const [noteByApp, setNoteByApp] = useState<Record<string, string>>({});
  const [notifyByApp, setNotifyByApp] = useState<Record<string, boolean>>({});

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        api.cms.admin.listCareers(),
        api.cms.admin.listApplications(1, filterCareerId, filterStatus, searchApps.trim() || undefined),
      ]);
      setCareers(jobsRes.items);
      setApplications(appsRes.items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load careers workspace");
    }
  }, [filterCareerId, filterStatus, searchApps]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectJob = (job: CareerDto) => {
    setSelectedJobId(job.id);
    setTitle(job.title);
    setSlug(job.slug);
    setDepartment(job.department);
    setLocation(job.location);
    setEmploymentType(job.employmentType);
    setExperienceLevel(job.experienceLevel);
    setSummary(job.summary);
    setDescription(job.description);
    setRequirementsText(job.requirements.join("\n"));
    setResponsibilitiesText(job.responsibilities.join("\n"));
    setBenefitsText(job.benefits.join("\n"));
    setSalaryRange(job.salaryRange);
    setDeadline(job.applicationDeadline ? job.applicationDeadline.slice(0, 10) : "");
  };

  const resetJob = () => {
    setSelectedJobId(null);
    setTitle("");
    setSlug("");
    setDepartment("Engineering");
    setLocation("Remote / Hybrid");
    setEmploymentType("full_time");
    setExperienceLevel("Mid-Level");
    setSummary("");
    setDescription("");
    setRequirementsText("");
    setResponsibilitiesText("");
    setBenefitsText("");
    setSalaryRange("");
    setDeadline("");
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim().toLowerCase(),
        department: department.trim(),
        location: location.trim(),
        employmentType,
        isInternship: employmentType === "internship",
        experienceLevel: experienceLevel.trim(),
        summary: summary.trim(),
        description: description.trim(),
        requirements: requirementsText.split("\n").map((s) => s.trim()).filter(Boolean),
        responsibilities: responsibilitiesText.split("\n").map((s) => s.trim()).filter(Boolean),
        benefits: benefitsText.split("\n").map((s) => s.trim()).filter(Boolean),
        salaryRange: salaryRange.trim(),
        applicationDeadline: deadline ? new Date(`${deadline}T23:59:59.000Z`).toISOString() : "",
      };
      if (selectedJobId) {
        await api.cms.admin.updateCareer(selectedJobId, payload);
        await api.cms.admin.revalidate(["/careers"]);
        onNotify("Job opening updated.");
      } else {
        const res = await api.cms.admin.createCareer(payload);
        setSelectedJobId(res.career.id);
        onNotify("Job opening created as Draft.");
      }
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save vacancy");
    }
  };

  const activeJob = careers.find((c) => c.id === selectedJobId) || null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab("jobs")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold ${subTab === "jobs" ? "bg-[#d31d24] text-white" : "border border-slate-200 bg-white dark:border-[#2b3442] dark:bg-[#171c26]"}`}
        >
          Job Openings ({careers.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("applications")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold ${subTab === "applications" ? "bg-[#d31d24] text-white" : "border border-slate-200 bg-white dark:border-[#2b3442] dark:bg-[#171c26]"}`}
        >
          Applications Inbox ({applications.length})
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">{error}</p>}

      {subTab === "jobs" ? (
        <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
          <aside className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2b3442] dark:bg-[#10141c]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Vacancies</span>
              <button type="button" onClick={resetJob} className="inline-flex items-center gap-1 rounded-lg bg-[#d31d24] px-2.5 py-1 text-[11px] font-semibold text-white">
                <Plus className="h-3.5 w-3.5" /> New Role
              </button>
            </div>
            <div className="space-y-1.5">
              {careers.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => selectJob(job)}
                  className={`w-full rounded-xl border p-3 text-left ${selectedJobId === job.id ? "border-[#d31d24] bg-white dark:bg-[#171c26]" : "border-slate-200 bg-white/70 dark:border-[#2b3442] dark:bg-[#171c26]/50"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold">{job.title}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">{job.status}</span>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-slate-500">{job.department} · {job.employmentType}</p>
                </button>
              ))}
            </div>
          </aside>

          <div className="space-y-4">
            {activeJob && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#2b3442] dark:bg-[#171c26]">
                <span className="text-xs font-bold">{activeJob.title} · {activeJob.status}</span>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={async () => { await api.cms.admin.publishCareer(activeJob.id, "publish"); await api.cms.admin.revalidate(["/careers"]); onNotify("Vacancy published."); await loadData(); }} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Publish</button>
                  <button type="button" onClick={async () => { await api.cms.admin.publishCareer(activeJob.id, "close"); await api.cms.admin.revalidate(["/careers"]); onNotify("Vacancy closed."); await loadData(); }} className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white">Close</button>
                  <button type="button" onClick={async () => { await api.cms.admin.publishCareer(activeJob.id, "archive"); await api.cms.admin.revalidate(["/careers"]); onNotify("Vacancy archived."); await loadData(); }} className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold">Archive</button>
                  <button type="button" onClick={async () => { if (!confirm("Delete vacancy?")) return; await api.cms.admin.deleteCareer(activeJob.id); resetJob(); await loadData(); }} aria-label="Delete job" className="rounded-lg border border-rose-200 p-1.5 text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveJob} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2b3442] dark:bg-[#171c26]">
              <div className="grid gap-3 sm:grid-cols-2">
                <input required placeholder="Job Title" value={title} onChange={(e) => { setTitle(e.target.value); if (!selectedJobId) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")); }} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <input required placeholder="Slug (e.g. product-designer)" value={slug} onChange={(e) => setSlug(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <input required placeholder="Department" value={department} onChange={(e) => setDepartment(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <input required placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value as CareerDto["employmentType"])} className="rounded-xl border bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]">
                  <option value="full_time">Full-Time</option>
                  <option value="part_time">Part-Time</option>
                  <option value="internship">Internship</option>
                  <option value="contract">Contract</option>
                </select>
                <input placeholder="Experience Level" value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <input placeholder="Compensation / Stipend Range" value={salaryRange} onChange={(e) => setSalaryRange(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <input type="date" aria-label="Application deadline" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>
              <input required placeholder="Short Summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
              <textarea required rows={3} placeholder="Role Description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
              <div className="grid gap-3 sm:grid-cols-3">
                <textarea rows={3} placeholder="Requirements (1 per line)" value={requirementsText} onChange={(e) => setRequirementsText(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <textarea rows={3} placeholder="Responsibilities (1 per line)" value={responsibilitiesText} onChange={(e) => setResponsibilitiesText(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
                <textarea rows={3} placeholder="Benefits (1 per line)" value={benefitsText} onChange={(e) => setBenefitsText(e.target.value)} className="rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>
              <button type="submit" className="rounded-xl bg-[#d31d24] px-5 py-2 text-xs font-semibold text-white hover:bg-[#b71920]">
                {selectedJobId ? "Update Job Opening" : "Create Draft Opening"}
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input aria-label="Search applicants" type="search" placeholder="Search candidate name or email..." value={searchApps} onChange={(e) => setSearchApps(e.target.value)} className="min-w-[200px] flex-1 rounded-xl border px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26]" />
            <select aria-label="Filter by position" value={filterCareerId} onChange={(e) => setFilterCareerId(e.target.value)} className="rounded-xl border bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26]">
              <option value="all">All Positions</option>
              {careers.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <select aria-label="Filter by applicant status" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="rounded-xl border bg-white px-3 py-2 text-xs dark:border-[#2b3442] dark:bg-[#171c26]">
              <option value="all">All Statuses</option>
              {JOB_APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {applications.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500">No applications match the current filters.</div>
          ) : (
            <div className="space-y-4">
              {applications.map((app) => (
                <div key={app.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-[#f2f5f8]">{app.fullName} · <span className="text-[#d31d24]">{app.careerTitle}</span></h4>
                      <p className="text-xs text-slate-500">{app.email} · {app.phone} · Applied {new Date(app.createdAt).toLocaleDateString()}</p>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs">
                        {app.linkedinUrl && <a href={app.linkedinUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#d31d24] underline">LinkedIn</a>}
                        {app.portfolioUrl && <a href={app.portfolioUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#d31d24] underline">Portfolio / GitHub</a>}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void api.cms.admin.downloadResumeBlob(app.id, app.resumeFilename)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-[#2b3442]"
                    >
                      <Download className="h-3.5 w-3.5" /> Resume ({app.resumeFilename})
                    </button>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-[#c3ccd7]"><strong>Experience:</strong> {app.relevantExperience}</p>
                  <p className="text-xs text-slate-600 dark:text-[#aab4c2]"><strong>Cover Letter:</strong> {app.coverLetter}</p>

                  {app.internalNotes.length > 0 && (
                    <div className="space-y-1 rounded-xl bg-slate-50 p-3 dark:bg-[#10141c]">
                      <p className="text-[11px] font-bold text-slate-600">Recruitment Notes</p>
                      {app.internalNotes.map((n, i) => (
                        <p key={i} className="text-xs text-slate-700 dark:text-[#c3ccd7]">{n.authorName}: {n.note}</p>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-[#2b3442]">
                    <select
                      aria-label={`Status for ${app.fullName}`}
                      defaultValue={app.status}
                      onChange={async (e) => {
                        const res = await api.cms.admin.updateApplication(app.id, {
                          status: e.target.value,
                          notifyApplicant: Boolean(notifyByApp[app.id]),
                        });
                        onNotify(`Status set to ${res.application.status}${res.notificationSent ? " & applicant emailed" : ""}.`);
                        await loadData();
                      }}
                      className="rounded-lg border bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-[#2b3442] dark:bg-[#10141c]"
                    >
                      {JOB_APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-[11px]">
                      <input type="checkbox" checked={Boolean(notifyByApp[app.id])} onChange={(e) => setNotifyByApp((prev) => ({ ...prev, [app.id]: e.target.checked }))} />
                      Email candidate on status change
                    </label>
                    <input
                      placeholder="Add internal recruitment note..."
                      value={noteByApp[app.id] || ""}
                      onChange={(e) => setNoteByApp((prev) => ({ ...prev, [app.id]: e.target.value }))}
                      className="min-w-[180px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs dark:border-[#2b3442] dark:bg-[#10141c]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!noteByApp[app.id]?.trim()) return;
                        await api.cms.admin.updateApplication(app.id, { note: noteByApp[app.id] });
                        setNoteByApp((prev) => ({ ...prev, [app.id]: "" }));
                        onNotify("Recruitment note saved.");
                        await loadData();
                      }}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
