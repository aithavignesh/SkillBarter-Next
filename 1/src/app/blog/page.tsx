import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";
import { PublicPageFrame } from "../../components/public/PublicPageFrame";

const articles = [
  { category: "Learning", title: "The best skill you can teach is the one you use every day", date: "May 12, 2025", read: "5 min read", summary: "You don't need to be an expert to help someone make their first breakthrough. Start with the things you already do well." },
  { category: "Community", title: "How to make your first skill exchange count", date: "April 28, 2025", read: "7 min read", summary: "A little preparation turns a good conversation into a focused, confidence-building learning session." },
  { category: "Perspective", title: "Why learning together helps us go further", date: "April 09, 2025", read: "4 min read", summary: "Peer learning makes room for curiosity, shared context, and the kind of progress that sticks." },
];

export default function BlogPage() {
  return (
    <PublicPageFrame eyebrow="Ideas & inspiration" title="Notes from the learning community." description="Stories, practical tips, and fresh perspectives on sharing what you know and learning something new.">
      <div className="grid gap-6 lg:grid-cols-3">
        {articles.map((article, index) => (
          <article key={article.title} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className={`flex h-48 items-end p-6 ${index === 1 ? "bg-gradient-to-br from-amber-100 to-orange-200" : index === 2 ? "bg-gradient-to-br from-emerald-100 to-teal-200" : "bg-gradient-to-br from-rose-100 to-red-200"}`}>
              <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-[#17233b]">{article.category}</span>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-3 text-xs text-slate-500"><span>{article.date}</span><span aria-hidden="true">·</span><span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{article.read}</span></div>
              <h2 className="mt-4 text-xl font-bold leading-snug text-[#17233b]">{article.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">{article.summary}</p>
              <Link href="/contact" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-[#b71920]">Read the story <ArrowUpRight className="h-4 w-4" /></Link>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 text-center text-sm text-slate-500">More stories are on the way. Have one to share? <Link href="/contact" className="font-semibold text-[#b71920]">Talk to our team.</Link></p>
    </PublicPageFrame>
  );
}
