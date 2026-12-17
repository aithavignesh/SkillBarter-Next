"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { CareerDto } from "@skillbarter/shared";
import { api } from "../../services/api";
import { sanitizeDisplayHtml } from "../../lib/cmsServer";
import { ArrowLeft, Briefcase, Calendar, CheckCircle2, MapPin, Upload } from "lucide-react";

export function CareerApplicationClient({ career }: { career: CareerDto | null }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [relevantExperience, setRelevantExperience] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ applicationId: string; confirmationEmailSent: boolean } | null>(null);

  if (!career) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-[#f2f5f8]">Position not found or closed</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-[#c3ccd7]">
          This role may have been filled or archived. Browse other active vacancies on our Careers page.
        </p>
        <Link href="/careers" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#d31d24] px-5 py-2.5 text-xs font-semibold text-white">
          <ArrowLeft className="h-4 w-4" /> View Open Roles
        </Link>
      </main>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeFile) {
      setError("Please attach your resume (PDF or DOCX, max 5MB).");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("fullName", fullName.trim());
      fd.append("email", email.trim());
      fd.append("phone", phone.trim());
      fd.append("linkedinUrl", linkedinUrl.trim());
      fd.append("portfolioUrl", portfolioUrl.trim());
      fd.append("relevantExperience", relevantExperience.trim());
      fd.append("coverLetter", coverLetter.trim());
      if (honeypot) fd.append("websiteHoneypot", honeypot);
      fd.append("resume", resumeFile);

      const res = await api.cms.careers.apply(career.slug, fd);
      setSubmitted({
        applicationId: res.applicationId,
        confirmationEmailSent: res.confirmationEmailSent,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not submit your application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f7f7f5] py-12 dark:bg-[#10141c]">
      <div className="mx-auto max-w-5xl space-y-8 px-5 sm:px-8">
        <Link href="/careers" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#b71920] hover:underline dark:text-[#ff858a]">
          <ArrowLeft className="h-3.5 w-3.5" /> All Open Positions
        </Link>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26] sm:p-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#b71920] dark:text-[#ff858a]">
            <span className="rounded-full bg-red-50 px-3 py-1 font-bold uppercase dark:bg-[#2d1a1f]">{career.department}</span>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700 dark:bg-[#202733] dark:text-[#c3ccd7]">
              {career.employmentType.replace("_", " ")}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-[#f2f5f8] sm:text-4xl">
            {career.title}
          </h1>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-[#aab4c2]">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {career.location}</span>
            <span className="inline-flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" /> {career.experienceLevel}</span>
            {career.applicationDeadline && (
              <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Deadline: {new Date(career.applicationDeadline).toLocaleDateString()}</span>
            )}
          </div>

          <div
            className="prose prose-sm mt-6 max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: sanitizeDisplayHtml(career.description) }}
          />

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {career.requirements.length > 0 && (
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-[#f2f5f8]">Requirements</h2>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-[#c3ccd7]">
                  {career.requirements.map((req) => <li key={req}>{req}</li>)}
                </ul>
              </div>
            )}
            {career.responsibilities.length > 0 && (
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-[#f2f5f8]">Responsibilities</h2>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-[#c3ccd7]">
                  {career.responsibilities.map((resp) => <li key={resp}>{resp}</li>)}
                </ul>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26] sm:p-10">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-[#f2f5f8]">Apply for {career.title}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-[#aab4c2]">
            Submit your details and resume securely. Only authorized HR administrators can view applications and download resumes.
          </p>

          {submitted ? (
            <div role="status" className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Application Submitted
              </div>
              <p className="mt-2 text-sm">
                Reference ID: <code>{submitted.applicationId}</code>.{" "}
                {submitted.confirmationEmailSent
                  ? "We sent a confirmation email to your inbox."
                  : "Your application and resume are stored securely for HR review."}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">{error}</p>}

              <div className="sr-only" aria-hidden="true">
                <label htmlFor="career-hp">Leave blank</label>
                <input id="career-hp" tabIndex={-1} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="app-name" className="block text-xs font-semibold">Full Name *</label>
                  <input id="app-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
                </div>
                <div>
                  <label htmlFor="app-email" className="block text-xs font-semibold">Email Address *</label>
                  <input id="app-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
                </div>
                <div>
                  <label htmlFor="app-phone" className="block text-xs font-semibold">Phone Number *</label>
                  <input id="app-phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
                </div>
                <div>
                  <label htmlFor="app-linkedin" className="block text-xs font-semibold">LinkedIn Profile URL</label>
                  <input id="app-linkedin" type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/..." className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="app-portfolio" className="block text-xs font-semibold">Portfolio / GitHub URL</label>
                  <input id="app-portfolio" type="url" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://github.com/..." className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
                </div>
              </div>

              <div>
                <label htmlFor="app-resume" className="block text-xs font-semibold">Resume (PDF or DOCX, max 5MB) *</label>
                <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#354050] dark:bg-[#10141c] dark:text-[#c3ccd7]">
                  <Upload className="h-4 w-4 text-[#d31d24]" aria-hidden="true" />
                  <span>{resumeFile ? `${resumeFile.name} (${Math.max(1, Math.round(resumeFile.size / 1024))} KB)` : "Choose resume file..."}</span>
                  <input
                    id="app-resume"
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="sr-only"
                    onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div>
                <label htmlFor="app-exp" className="block text-xs font-semibold">Relevant Experience *</label>
                <textarea id="app-exp" required rows={3} value={relevantExperience} onChange={(e) => setRelevantExperience(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>

              <div>
                <label htmlFor="app-cover" className="block text-xs font-semibold">Cover Letter *</label>
                <textarea id="app-cover" required rows={4} value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>

              <button type="submit" disabled={submitting} className="inline-flex min-h-11 items-center rounded-xl bg-[#d31d24] px-6 py-3 text-sm font-semibold text-white hover:bg-[#b71920] disabled:opacity-50">
                {submitting ? "Submitting Application..." : "Submit Application"}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
