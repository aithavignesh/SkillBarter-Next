import Link from "next/link";
import { Repeat, ShieldCheck, Heart } from "lucide-react";

const linkClass =
  "footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]";

export function Footer() {
  return (
    <footer className="footer-cinematic border-t border-[#26324b] py-12 text-xs">
      <div className="footer-cinematic__content mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="col-span-2 sm:col-span-1">
            <div className="mb-3 flex items-center gap-2 text-lg font-bold text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d31d24] text-white">
                <Repeat aria-hidden="true" className="h-4 w-4" />
              </span>
              <span>SkillBarter</span>
            </div>
            <p className="text-xs leading-5 text-[#d5dbe5]">
              &ldquo;Your Skills. Your Community. Your Currency.&rdquo;
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#f3a6aa]">
              <ShieldCheck aria-hidden="true" className="h-4 w-4" /> Zero cash exchange platform
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Company</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/" className={linkClass}>Home</Link></li>
              <li><Link href="/about" className={linkClass}>About Us</Link></li>
              <li><Link href="/services" className={linkClass}>Services &amp; Products</Link></li>
              <li><Link href="/careers" className={linkClass}>Careers</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Resources</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/blog" className={linkClass}>Blog &amp; Insights</Link></li>
              <li><Link href="/clients" className={linkClass}>Clients &amp; Partners</Link></li>
              <li><Link href="/testimonials" className={linkClass}>Testimonials</Link></li>
              <li><Link href="/faq" className={linkClass}>FAQs</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Platform &amp; Trust</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/discover" className={linkClass}>Discover Skills</Link></li>
              <li><Link href="/community" className={linkClass}>Community Feed</Link></li>
              <li><Link href="/safety" className={linkClass}>Safety &amp; Moderation</Link></li>
              <li><Link href="/contact" className={linkClass}>Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Legal &amp; Account</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/privacy-policy" className={linkClass}>Privacy Policy</Link></li>
              <li><Link href="/terms-of-service" className={linkClass}>Terms of Service</Link></li>
              <li><Link href="/login" className={linkClass}>Sign In</Link></li>
              <li><Link href="/register" className={linkClass}>Join Community</Link></li>
              <li><Link href="/offline" className={linkClass}>Offline Status</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-8 text-xs text-[#c3c9d3] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} SkillBarter. Open collaboration without money.</p>
          <p className="flex items-center gap-1.5">
            Made with <Heart aria-hidden="true" className="h-3 w-3 fill-[#d31d24] text-[#d31d24]" /> for peer-to-peer learning.
          </p>
        </div>
      </div>
    </footer>
  );
}
