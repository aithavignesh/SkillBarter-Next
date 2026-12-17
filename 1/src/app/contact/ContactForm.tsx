"use client";

import { useState, type FormEvent } from "react";

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-bold text-[#17233b]">Send us a message</h2>
      <p className="mt-2 text-sm text-slate-500">Tell us a little about how we can help.</p>
      {submitted ? (
        <div role="status" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          Thanks for reaching out. The contact form is a frontend preview and is not connected to a message service yet.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">Your name<input required name="name" autoComplete="name" className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#d31d24] focus:outline-none focus:ring-2 focus:ring-red-100" /></label>
            <label className="text-sm font-medium text-slate-700">Email address<input required type="email" name="email" autoComplete="email" className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#d31d24] focus:outline-none focus:ring-2 focus:ring-red-100" /></label>
          </div>
          <label className="block text-sm font-medium text-slate-700">What can we help with?<select name="topic" className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#d31d24] focus:outline-none focus:ring-2 focus:ring-red-100"><option>General question</option><option>Partnership</option><option>Press enquiry</option><option>Careers</option></select></label>
          <label className="block text-sm font-medium text-slate-700">Message<textarea required name="message" rows={5} className="mt-1.5 block w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#d31d24] focus:outline-none focus:ring-2 focus:ring-red-100" /></label>
          <button type="submit" className="rounded-xl bg-[#d31d24] px-5 py-3 text-sm font-bold text-white hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2">Send message</button>
        </div>
      )}
    </form>
  );
}
