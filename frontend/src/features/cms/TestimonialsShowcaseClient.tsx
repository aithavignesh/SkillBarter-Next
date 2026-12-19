"use client";

import React, { useState } from "react";
import type { TestimonialDto } from "@skillbarter/shared";
import { api } from "../../services/api";
import { CheckCircle2, MessageSquareQuote, Star } from "lucide-react";

export function TestimonialsShowcaseClient({ initialTestimonials }: { initialTestimonials: TestimonialDto[] }) {
  const [authorName, setAuthorName] = useState("");
  const [authorRole, setAuthorRole] = useState("");
  const [company, setCompany] = useState("");
  const [exchangeTopic, setExchangeTopic] = useState("");
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [story, setStory] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.cms.testimonials.submit({
        authorName: authorName.trim(),
        authorRole: authorRole.trim(),
        company: company.trim(),
        rating,
        quote: quote.trim(),
        story: story.trim(),
        exchangeTopic: exchangeTopic.trim(),
        videoUrl: videoUrl.trim(),
        ...(honeypot ? { websiteHoneypot: honeypot } : {}),
      });
      setSubmitted(true);
      setAuthorName("");
      setAuthorRole("");
      setCompany("");
      setExchangeTopic("");
      setQuote("");
      setStory("");
      setVideoUrl("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit testimonial.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl space-y-12 px-5 py-12 sm:px-8 lg:px-10">
      {initialTestimonials.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-[#2b3442] dark:bg-[#171c26]">
          <MessageSquareQuote className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-[#f2f5f8]">
            No approved testimonials published yet
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-[#c3ccd7]">
            SkillBarter never publishes fabricated reviews. Genuine stories submitted below enter our moderation queue and appear once approved by an administrator.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {initialTestimonials.map((item) => (
            <article key={item.id} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
              <div className="flex items-center gap-1 text-amber-500" role="img" aria-label={`Rated ${item.rating} out of 5`}>
                {Array.from({ length: item.rating }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-current" aria-hidden="true" />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-sm leading-6 text-slate-700 dark:text-[#edf2f7]">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              {item.story && (
                <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-[#c3ccd7]">{item.story}</p>
              )}
              {item.videoUrl && (
                <a href={item.videoUrl} target="_blank" rel="noopener noreferrer" className="mt-3 text-xs font-semibold text-[#b71920] underline dark:text-[#ff858a]">
                  Watch video testimonial →
                </a>
              )}
              <div className="mt-5 border-t border-slate-100 pt-4 text-xs dark:border-[#2b3442]">
                <p className="font-bold text-slate-900 dark:text-[#f2f5f8]">{item.authorName}</p>
                <p className="text-slate-500">
                  {item.authorRole}{item.company ? ` · ${item.company}` : ""}
                  {item.exchangeTopic ? ` · Exchanged: ${item.exchangeTopic}` : ""}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Authentic Submission Form */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26] sm:p-10">
        <h2 className="text-xl font-bold text-slate-900 dark:text-[#f2f5f8]">Share Your SkillBarter Story</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-[#aab4c2]">
          Submitted stories are reviewed by an administrator before publication.
        </p>

        {submitted ? (
          <div role="status" className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
            <p className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Thank you! Your testimonial has been submitted for moderation.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">{error}</p>}

            <div className="sr-only" aria-hidden="true">
              <label htmlFor="testi-hp">Leave blank</label>
              <input id="testi-hp" tabIndex={-1} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="t-name" className="block text-xs font-semibold">Your Name *</label>
                <input id="t-name" required value={authorName} onChange={(e) => setAuthorName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>
              <div>
                <label htmlFor="t-role" className="block text-xs font-semibold">Your Role / Discipline *</label>
                <input id="t-role" required value={authorRole} onChange={(e) => setAuthorRole(e.target.value)} placeholder="e.g. Frontend Engineer" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>
              <div>
                <label htmlFor="t-company" className="block text-xs font-semibold">Organization (Optional)</label>
                <input id="t-company" value={company} onChange={(e) => setCompany(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>
              <div>
                <label htmlFor="t-topic" className="block text-xs font-semibold">Skills Exchanged</label>
                <input id="t-topic" value={exchangeTopic} onChange={(e) => setExchangeTopic(e.target.value)} placeholder="e.g. React for Spanish" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>
              <div>
                <label htmlFor="t-rating" className="block text-xs font-semibold">Rating *</label>
                <select id="t-rating" value={rating} onChange={(e) => setRating(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-[#2b3442] dark:bg-[#10141c]">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="t-video" className="block text-xs font-semibold">Optional Video URL</label>
                <input id="t-video" type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>
            </div>

            <div>
              <label htmlFor="t-quote" className="block text-xs font-semibold">Summary Quote *</label>
              <textarea id="t-quote" required minLength={15} rows={3} value={quote} onChange={(e) => setQuote(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>

            <div>
              <label htmlFor="t-story" className="block text-xs font-semibold">Detailed Success Story (Optional)</label>
              <textarea id="t-story" rows={3} value={story} onChange={(e) => setStory(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
            </div>

            <button type="submit" disabled={submitting} className="inline-flex min-h-11 items-center rounded-xl bg-[#d31d24] px-6 py-3 text-sm font-semibold text-white hover:bg-[#b71920]">
              {submitting ? "Submitting..." : "Submit Testimonial for Review"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
