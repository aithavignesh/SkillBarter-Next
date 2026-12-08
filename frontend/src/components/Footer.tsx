import Link from "next/link";
import { Repeat, ShieldCheck, Heart } from "lucide-react";

export function Footer() {
  return (
    <footer className="footer-cinematic border-t border-[#26324b] py-12 text-xs">
      <div className="footer-cinematic__content mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div>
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
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/discover"
                  className="footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
                >
                  Discover Skills
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  href="/community"
                  className="footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
                >
                  Community Feed
                </Link>
              </li>
              <li>
                <Link
                  href="/offline"
                  className="footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
                >
                  Offline &amp; App Status
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Trust &amp; Safety</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/safety"
                  className="footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
                >
                  Safety &amp; Moderation
                </Link>
              </li>
              <li>
                <Link
                  href="/trust"
                  className="footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
                >
                  Trust &amp; Reputation
                </Link>
              </li>
              <li>
                <Link
                  href="/about#guidelines"
                  className="footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
                >
                  Exchange Guidelines
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Account</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/login"
                  className="footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  href="/register"
                  className="footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
                >
                  Join Community
                </Link>
              </li>
              <li>
                <Link
                  href="/support/faq"
                  className="footer-cinematic__link rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3a6aa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
                >
                  Help &amp; FAQ
                </Link>
              </li>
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
