import Link from "next/link";
import { ArrowRight, MapPin, Sparkles } from "lucide-react";
import { PublicPageFrame } from "../../components/public/PublicPageFrame";

const roles = [
  { title: "Community Partnerships Lead", type: "Full-time", location: "Remote · India", team: "Community" },
  { title: "Product Designer", type: "Full-time", location: "Remote", team: "Product" },
  { title: "Community Experience Intern", type: "Internship", location: "Remote · Flexible", team: "Community" },
];

export default function CareersPage() {
  return (
    <PublicPageFrame eyebrow="Careers at SkillBarter" title="Help make learning more human." description="We’re building a more generous way to learn. Join a curious, collaborative team helping people unlock the value of what they know.">
      <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
        <section className="rounded-3xl bg-[#17233b] p-8 text-white">
          <Sparkles className="h-7 w-7 text-red-200" />
          <h2 className="mt-5 text-2xl font-bold">Bring your whole self.</h2>
          <p className="mt-3 text-sm leading-7 text-slate-300">We value thoughtful ideas, a bias toward learning, and people who believe our best work happens together.</p>
          <Link href="/contact" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-white hover:text-red-200">Get in touch <ArrowRight className="h-4 w-4" /></Link>
        </section>
        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div><p className="text-xs font-bold uppercase tracking-widest text-[#b71920]">Open roles</p><h2 className="mt-2 text-2xl font-bold text-[#17233b]">Find your place here</h2></div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-500">{roles.length} opportunities</span>
          </div>
          <div className="space-y-3">
            {roles.map((role) => (
              <article key={role.title} className="rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div><span className="text-xs font-semibold text-[#b71920]">{role.team}</span><h3 className="mt-1 text-lg font-bold text-[#17233b]">{role.title}</h3><div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500"><span>{role.type}</span><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{role.location}</span></div></div>
                  <Link href="/contact?subject=careers" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-red-200 hover:text-[#b71920]">Enquire</Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
      <p className="mt-8 text-sm text-slate-500">Interested in a future opportunity? <Link href="/contact" className="font-semibold text-[#b71920]">Introduce yourself.</Link></p>
    </PublicPageFrame>
  );
}
