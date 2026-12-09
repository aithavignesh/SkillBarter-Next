import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";
import { ToastProvider } from "../context/ToastContext";
import { PwaProvider } from "../context/PwaContext";
import { Navbar } from "../components/Navbar";
import { Footer } from "../components/Footer";
import { MobileBottomNav } from "../components/MobileBottomNav";
import { RouteGuard } from "../components/auth/RouteGuard";
import {
  PwaInstallBanner,
  PwaInstallButton,
  PwaInstallGuideSheet,
  PwaIosSheet,
  PwaUpdateBanner,
} from "../components/pwa/PwaComponents";

export const viewport: Viewport = {
  themeColor: "#d31d24",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  applicationName: "SkillBarter",
  title: "SkillBarter | Peer-to-Peer Skill Exchange",
  description: "Exchange skills, connect with people and learn together.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SkillBarter",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full bg-[#f7f7f5] text-[#17233b] antialiased">
      <body className="flex min-h-full flex-col pb-16 font-sans lg:pb-0">
        <ThemeProvider>
          <ToastProvider>
            <PwaProvider>
              <AuthProvider>
                <Navbar installButton={<PwaInstallButton />} />
                <PwaInstallBanner />
                <div className="flex-1">
                  <RouteGuard>{children}</RouteGuard>
                </div>
                <Footer />
                <MobileBottomNav />
                <PwaIosSheet />
                <PwaInstallGuideSheet />
                <PwaUpdateBanner />
              </AuthProvider>
            </PwaProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
