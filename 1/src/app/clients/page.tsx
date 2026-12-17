import Link from "next/link";
import { ArrowRight, Building2, HeartHandshake, UsersRound } from "lucide-react";
import { PublicPageFrame } from "../../components/public/PublicPageFrame";

const partners = ["Open Skills Collective", "GoodWork Studio", "Learning Loop", "Common Ground", "Next Chapter", "People First"];

export default function ClientsPage() {
  return (
    <PublicPageFrame eyebrow="Our community" title="Better learning happens together." description="We collaborate with organizations and community builders who believe knowledge grows when it is shared.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {partners.map((partner, index) => <article key={partner} className="flex min-h-40 flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-[#17233b]"><Building2 className="h-5 w-5" /></div><div className="mt-8"><h2 className="text-lg font-bold text-[#17233b]">{partner}</h2><p className="mt-1 text-sm text-slate-500">{["Learning partner", "Community partner", "Social impact"][index % 3]}</p></div></article>)}
      </div>
      <section className="mt-8 grid gap-6 rounded-3xl border border-red-100 bg-red-50/60 p-7 sm:grid-cols-[1fr_auto] sm:items-center sm:p-9">
        <div><div className="flex items-center gap-2 text-[#b71920]"><HeartHandshake className="h-5 w-5" /><span className="text-sm font-bold">Make an impact together</span></div><h2 className="mt-3 text-2xl font-bold text-[#17233b]">Build a learning community with us.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">We’re always interested in thoughtful partnerships that help people learn and share more.</p></div>
        <Link href="/contact" className="inline-flex items-center gap-2 rounded-xl bg-[#d31d24] px-5 py-3 text-sm font-bold text-white hover:bg-[#b71920]">Partner with us <ArrowRight className="h-4 w-4" /></Link>
      </section>
      <p className="mt-8 flex items-center gap-2 text-sm text-slate-500"><UsersRound className="h-4 w-4" />Our partners help make open, practical learning accessible to more people.</p>
    </PublicPageFrame>
  );
}
