"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";
import { Navbar } from "./Navbar";

export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin/cms")) return <>{children}</>;

  return (
    <>
      <Navbar />
      <div className="flex-1">{children}</div>
      <Footer />
      <MobileBottomNav />
    </>
  );
}
