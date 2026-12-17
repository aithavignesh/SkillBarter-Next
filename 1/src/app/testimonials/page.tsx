import Link from "next/link";
import { Quote, Star } from "lucide-react";
import { PublicPageFrame } from "../../components/public/PublicPageFrame";

const stories = [
  { quote: "I helped someone get started with frontend basics, and came away with a much better eye for visual design. We both got something real out of it.", name: "Aarav M.", role: "Developer & curious designer", initials: "AM" },
  { quote: "The exchange made learning feel less intimidating. We set one small goal, worked through it together, and I left ready to keep going.", name: "Mira S.", role: "Language learner", initials: "MS" },
  { quote: "It’s refreshing to meet people who are generous with what they know. The best part is that you can contribute from day one.", name: "Rohan K.", role: "Community member", initials: "RK" },
];

export default function TestimonialsPage() {
  return (
    <PublicPageFrame eyebrow="Member stories" title="Growth is better when it’s shared." description="Every skill exchange is a chance to teach, learn, and see what becomes possible when people help each other.">
      <div className="grid gap-5 lg:grid-cols-3">
        {stories.map((story) => <article key={story.name} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-7 shadow-sm"><div className="flex items-center justify-between"><Quote className="h-7 w-7 text-red-200" /><div className="flex gap-0.5 text-amber-400" aria-label="5 out of 5 stars">{Array.from({ length: 5 }, (_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}</div></div><blockquote className="mt-6 flex-1 text-base leading-7 text-slate-700">“{story.quote}”</blockquote><div className="mt-7 flex items-center gap-3 border-t border-slate-100 pt-5"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-[#b71920]">{story.initials}</span><div><p className="text-sm font-bold text-[#17233b]">{story.name}</p><p className="text-xs text-slate-500">{story.role}</p></div></div></article>)}
      </div>
      <div className="mt-8 rounded-3xl bg-[#17233b] p-8 text-center text-white"><p className="text-2xl font-bold">Your story starts with a conversation.</p><p className="mt-2 text-sm text-slate-300">Find a person who has a skill you want—and share something you know in return.</p><Link href="/register" className="mt-5 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#17233b] hover:bg-slate-100">Start an exchange</Link></div>
    </PublicPageFrame>
  );
}
