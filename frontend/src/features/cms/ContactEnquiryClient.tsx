"use client";

import React, { useState } from "react";
import { ENQUIRY_CATEGORIES } from "@skillbarter/shared";
import { api } from "../../services/api";
import { CheckCircle2, Clock, Mail, MapPin, Phone } from "lucide-react";

export function ContactEnquiryClient({ contactMeta }: { contactMeta: Record<string, string> }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<string>("general");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ enquiryId: string; notificationSent: boolean } | null>(null);

  const mapEmbedUrl =
    contactMeta.mapEmbedUrl && contactMeta.mapEmbedUrl.startsWith("https://")
      ? contactMeta.mapEmbedUrl
      : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.cms.contact({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject: subject.trim(),
        category,
        message: message.trim(),
        ...(honeypot ? { websiteHoneypot: honeypot } : {}),
      });
      setResult({ enquiryId: res.enquiryId, notificationSent: res.notificationSent });
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        {/* Contact Details & Optional Map */}
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
            <h2 className="text-lg font-bold text-slate-900 dark:text-[#f2f5f8]">Direct Contact Channels</h2>
            <ul className="mt-5 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#d31d24]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Business Email</p>
                  <p className="text-slate-800 dark:text-[#edf2f7]">{contactMeta.email || "support@skillbarter.example"}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#d31d24]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Phone</p>
                  <p className="text-slate-800 dark:text-[#edf2f7]">{contactMeta.phone || "+91 80 0000 0000"}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#d31d24]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Business Address</p>
                  <p className="text-slate-800 dark:text-[#edf2f7]">{contactMeta.address || "Bengaluru, India (Remote-First Operations)"}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#d31d24]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Customer Support Hours</p>
                  <p className="text-slate-800 dark:text-[#edf2f7]">{contactMeta.supportHours || "Mon–Fri, 9:30 AM – 6:30 PM IST"}</p>
                </div>
              </li>
            </ul>

            {contactMeta.githubUrl && (
              <div className="mt-6 border-t border-slate-100 pt-4 text-xs dark:border-[#2b3442]">
                <span className="font-bold uppercase text-slate-500">Repository &amp; Updates: </span>
                <a href={contactMeta.githubUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#b71920] underline dark:text-[#ff858a]">
                  GitHub
                </a>
              </div>
            )}
          </div>

          {mapEmbedUrl && (
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-[#2b3442]">
              <iframe
                title="SkillBarter location map"
                src={mapEmbedUrl}
                className="h-64 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}
        </div>

        {/* Enquiry Form */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2b3442] dark:bg-[#171c26] sm:p-8">
          <h2 className="text-xl font-bold text-slate-900 dark:text-[#f2f5f8]">Send an Enquiry</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#aab4c2]">
            Enquiries are logged directly for our Support &amp; Operations Administrators in the CMS inbox.
          </p>

          {result ? (
            <div role="status" className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Enquiry Received
              </div>
              <p className="mt-2 text-sm">
                Reference ID: <code>{result.enquiryId}</code>. Our team will respond via email.
              </p>
              <button
                type="button"
                onClick={() => setResult(null)}
                className="mt-4 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
              >
                Send Another Enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">{error}</p>}

              <div className="sr-only" aria-hidden="true">
                <label htmlFor="contact-hp">Website</label>
                <input id="contact-hp" tabIndex={-1} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold">Full Name *</label>
                  <input id="contact-name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold">Email Address *</label>
                  <input id="contact-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
                </div>
                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-semibold">Phone (Optional)</label>
                  <input id="contact-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
                </div>
                <div>
                  <label htmlFor="contact-category" className="block text-xs font-semibold">Enquiry Category *</label>
                  <select id="contact-category" value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]">
                    {ENQUIRY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold">Subject *</label>
                <input id="contact-subject" required value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold">Message *</label>
                <textarea id="contact-message" required minLength={15} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-[#2b3442] dark:bg-[#10141c]" />
              </div>

              <button type="submit" disabled={submitting} className="inline-flex min-h-11 items-center rounded-xl bg-[#d31d24] px-6 py-3 text-sm font-semibold text-white hover:bg-[#b71920] disabled:opacity-50">
                {submitting ? "Sending Enquiry..." : "Submit Enquiry"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
