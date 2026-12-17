import { PublicPageFrame } from "../../components/public/PublicPageFrame";

const sections = [
  ["Information we collect", "We collect information you provide when creating or updating an account, using community features, or contacting us. This may include profile details, skills, communications, and feedback."],
  ["How we use information", "Information is used to provide and improve the service, help members discover relevant exchanges, maintain safety, and respond to support requests."],
  ["Sharing and visibility", "Profile details and content you choose to share may be visible to other members. We do not represent that private communications are public; use care when sharing sensitive information."],
  ["Your choices", "You can review and update account information through your profile settings. You may contact us with questions about your information or privacy choices."],
  ["Security and retention", "We use reasonable safeguards designed to protect information. No online service can guarantee absolute security, and information is retained only as needed for service and legal purposes."],
];

export default function PrivacyPage() {
  return <PublicPageFrame eyebrow="Legal" title="Privacy policy" description="Last updated: December 17, 2026. This page explains the information SkillBarter handles and the choices available to you.">
    <article className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
      <p className="mb-8 text-sm leading-7 text-slate-600">We believe trust starts with clarity. This policy describes our current approach in plain language and should be updated to reflect the final production service and applicable legal requirements.</p>
      <div className="space-y-8">{sections.map(([title, text]) => <section key={title}><h2 className="text-lg font-bold text-[#17233b]">{title}</h2><p className="mt-2 text-sm leading-7 text-slate-600">{text}</p></section>)}</div>
      <p className="mt-8 border-t border-slate-100 pt-6 text-sm text-slate-500">Questions about privacy? Contact us at <a className="font-semibold text-[#b71920]" href="mailto:privacy@skillbarter.com">privacy@skillbarter.com</a>.</p>
    </article>
  </PublicPageFrame>;
}
