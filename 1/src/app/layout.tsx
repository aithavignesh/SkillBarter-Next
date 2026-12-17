import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "../context/AuthContext";
import { SiteChrome } from "../components/SiteChrome";

export const metadata: Metadata = {
  title: "SkillBarter-Next | Peer-to-Peer Skill Exchange",
  description: "Exchange skills fairly without money. Learn what you need by teaching what you know.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full bg-slate-50 text-slate-900 antialiased">
      <body className="flex min-h-full flex-col pb-16 font-sans md:pb-0">
        <AuthProvider>
          <SiteChrome>{children}</SiteChrome>
        </AuthProvider>
      </body>
    </html>
  );
}
