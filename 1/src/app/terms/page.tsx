import { PublicPageFrame } from "../../components/public/PublicPageFrame";

const terms = [
  ["Using SkillBarter", "You agree to provide accurate account information, keep your credentials secure, and use the service in accordance with applicable laws and these terms."],
  ["Community conduct", "Treat members respectfully. Do not harass, impersonate, mislead, or share content that violates another person's rights. Use reporting tools to flag safety concerns."],
  ["Skill exchanges", "Members are responsible for agreeing on the scope, schedule, and format of an exchange. SkillBarter does not guarantee a particular learning outcome or endorse every member's claims."],
  ["Content and feedback", "You retain rights to content you submit while granting us permission to host and display it as needed to operate the service. Feedback should be genuine and respectful."],
  ["Availability and changes", "We may update or change features to improve the service. We will make reasonable efforts to communicate material changes and maintain a safe, reliable platform."],
];

export default function TermsPage() {
  return <PublicPageFrame eyebrow="Legal" title="Terms of service" description="Last updated: December 17, 2026. These terms describe the basic expectations for using SkillBarter.">
    <article className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
      <p className="mb-8 text-sm leading-7 text-slate-600">By accessing SkillBarter, you agree to these terms. The final terms should be reviewed by qualified counsel before production use.</p>
      <div className="space-y-8">{terms.map(([title, text]) => <section key={title}><h2 className="text-lg font-bold text-[#17233b]">{title}</h2><p className="mt-2 text-sm leading-7 text-slate-600">{text}</p></section>)}</div>
      <p className="mt-8 border-t border-slate-100 pt-6 text-sm text-slate-500">Questions? Contact <a className="font-semibold text-[#b71920]" href="mailto:legal@skillbarter.com">legal@skillbarter.com</a>.</p>
    </article>
  </PublicPageFrame>;
}
