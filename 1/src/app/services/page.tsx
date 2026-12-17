import Link from "next/link";
import { ArrowRight, BookOpen, Compass, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";
import { PublicPageFrame } from "../../components/public/PublicPageFrame";

const offers = [
  { icon: Compass, title: "Skill discovery", description: "Explore a growing community of people ready to teach, learn, and build together." },
  { icon: HeartHandshake, title: "One-to-one exchanges", description: "Make a fair swap around your goals: share your strengths and learn something new in return." },
  { icon: BookOpen, title: "Guided learning", description: "Turn a broad interest into a practical session with a clear focus and a peer who has done it before." },
  { icon: ShieldCheck, title: "Trust and community", description: "Use profiles, reviews, and safety tools to make thoughtful connections with other members." },
];

export default function ServicesPage() {
  return (
    <PublicPageFrame
      eyebrow="What we offer"
      title="Make your skills go further."
      description="SkillBarter helps people trade knowledge, grow their confidence, and make progress through practical peer-to-peer learning."
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {offers.map(({ icon: Icon, title, description }, index) => (
          <article key={title} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${index % 2 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-[#b71920]"}`}>
              <Icon aria-hidden="true" className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-xl font-bold text-[#17233b]">{title}</h2>
            <p className="mt-2 leading-7 text-slate-600">{description}</p>
          </article>
        ))}
      </div>
      <section className="mt-10 flex flex-col gap-5 rounded-3xl bg-[#17233b] p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
        <div>
          <p className="text-sm font-semibold text-red-200">A better way to learn</p>
          <h2 className="mt-2 text-2xl font-bold">Start with what you already know.</h2>
        </div>
        <Link href="/register" className="inline-flex items-center gap-2 self-start rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#17233b] hover:bg-slate-100">
          Join the community <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
      <div className="mt-8 flex items-center gap-2 text-sm text-slate-500"><Sparkles className="h-4 w-4 text-[#b71920]" />Built for real people, practical skills, and generous knowledge-sharing.</div>
    </PublicPageFrame>
  );
}
