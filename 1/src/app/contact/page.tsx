import { Mail, MessageCircle, MapPin } from "lucide-react";
import { PublicPageFrame } from "../../components/public/PublicPageFrame";
import { ContactForm } from "./ContactForm";

export default function ContactPage() {
  return (
    <PublicPageFrame eyebrow="Contact" title="We’d love to hear from you." description="Questions, ideas, partnership opportunities, or just a quick hello—our team is listening.">
      <div className="grid gap-8 lg:grid-cols-[.7fr_1.3fr]">
        <aside className="space-y-4">
          {[
            { icon: Mail, title: "Email", text: "hello@skillbarter.com" },
            { icon: MessageCircle, title: "Community", text: "Get support from fellow members" },
            { icon: MapPin, title: "Where we work", text: "A community without borders" },
          ].map(({ icon: Icon, title, text }) => <div key={title} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#b71920]"><Icon className="h-5 w-5" /></span><div><h2 className="font-bold text-[#17233b]">{title}</h2><p className="mt-1 text-sm text-slate-500">{text}</p></div></div>)}
          <p className="px-1 text-xs leading-5 text-slate-500">For safety concerns, please use the report and support tools in your account.</p>
        </aside>
        <ContactForm />
      </div>
    </PublicPageFrame>
  );
}
