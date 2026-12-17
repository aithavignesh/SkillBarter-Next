import Link from "next/link";
import { PublicPageFrame } from "../../components/public/PublicPageFrame";

const groups = [
  { title: "Getting started", items: [
    ["What is SkillBarter?", "SkillBarter is a community for reciprocal learning. Share a skill you know and connect with someone who can help you learn a new one."],
    ["Is it free to use?", "The core idea is a skill-for-skill exchange. Create a profile and explore the community without money being the starting point."],
  ] },
  { title: "Skill exchanges", items: [
    ["What can I teach or learn?", "Anything practical that can be shared peer-to-peer—from design, coding, and languages to cooking, music, and career skills."],
    ["How do I find the right person?", "Browse member profiles, compare skills and goals, then start a conversation to agree on a focused, comfortable exchange."],
  ] },
  { title: "Safety and trust", items: [
    ["How can I make an exchange feel safe?", "Review profiles and feedback, communicate clearly, choose an appropriate meeting format, and use the platform's reporting and blocking tools when needed."],
    ["Can I leave a review?", "After an exchange, share honest, constructive feedback to help the community make informed connections."],
  ] },
];

export default function FaqPage() {
  return (
    <PublicPageFrame eyebrow="Help center" title="Frequently asked questions." description="A few helpful answers to get you started with sharing skills and learning from your community.">
      <div className="mx-auto max-w-4xl space-y-10">
        {groups.map((group) => <section key={group.title}><h2 className="mb-4 text-xl font-bold text-[#17233b]">{group.title}</h2><div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white px-5 sm:px-7">{group.items.map(([question, answer]) => <details key={question} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[#17233b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24]">{question}<span className="text-xl font-normal text-[#b71920] transition-transform group-open:rotate-45" aria-hidden="true">+</span></summary><p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{answer}</p></details>)}</div></section>)}
        <p className="rounded-2xl bg-red-50 p-5 text-sm text-slate-700">Still have questions? <Link href="/contact" className="font-semibold text-[#b71920]">Get in touch with us.</Link></p>
      </div>
    </PublicPageFrame>
  );
}
