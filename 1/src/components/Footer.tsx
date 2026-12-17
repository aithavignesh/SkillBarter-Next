import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">SkillBarter</h4>
            <p className="mt-3 text-xs leading-5 text-slate-500">
              A fair, collaborative skill exchange platform connecting knowledge seekers and sharers.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/discover" className="transition-colors hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 rounded-sm">Discover Skills</Link></li>
              <li><Link href="/services" className="transition-colors hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 rounded-sm">Services</Link></li>
              <li><Link href="/about" className="transition-colors hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 rounded-sm">About us</Link></li>
              <li><Link href="/community" className="transition-colors hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 rounded-sm">Community Feed</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Company</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/blog" className="transition-colors hover:text-[#d31d24]">Insights</Link></li>
              <li><Link href="/careers" className="transition-colors hover:text-[#d31d24]">Careers</Link></li>
              <li><Link href="/clients" className="transition-colors hover:text-[#d31d24]">Our partners</Link></li>
              <li><Link href="/contact" className="transition-colors hover:text-[#d31d24]">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Trust & Safety</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/safety" className="transition-colors hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 rounded-sm">Safety & Moderation</Link></li>
              <li><Link href="/about#guidelines" className="transition-colors hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 rounded-sm">Exchange Guidelines</Link></li>
              <li><Link href="/faq" className="transition-colors hover:text-[#d31d24]">FAQs</Link></li>
              <li><Link href="/privacy" className="transition-colors hover:text-[#d31d24]">Privacy policy</Link></li>
              <li><Link href="/terms" className="transition-colors hover:text-[#d31d24]">Terms of service</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Account</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/login" className="transition-colors hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 rounded-sm">Sign In</Link></li>
              <li><Link href="/register" className="transition-colors hover:text-[#d31d24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 rounded-sm">Join Community</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-slate-100 pt-8 flex flex-col sm:flex-row justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SkillBarter. Open collaboration without money.</p>
          <p>Built with Next.js App Router, Express, TypeScript, and MongoDB.</p>
        </div>
      </div>
    </footer>
  );
}
