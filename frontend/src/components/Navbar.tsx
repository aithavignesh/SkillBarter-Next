"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useState, useEffect, useRef } from "react";
import { isCmsAdminRole, type NotificationDto } from "@skillbarter/shared";
import { api } from "../services/api";
import { ProductNavigation } from "./ProductNavigation";
import {
  Repeat,
  Compass,
  ArrowLeftRight,
  MessageSquare,
  Users,
  ShieldCheck,
  Bell,
  LogOut,
  Menu,
  X,
  BookOpen,
  Sun,
  Moon,
  Search,
  ChevronDown,
  User as UserIcon,
  Settings,
  CheckCheck,
} from "lucide-react";

export function Navbar({ installButton }: { installButton?: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [activeAdminSection, setActiveAdminSection] = useState("overview");
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [recentNotifications, setRecentNotifications] = useState<NotificationDto[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const notificationsRef = useRef<HTMLDivElement>(null);
  const notificationsBtnRef = useRef<HTMLButtonElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setShowNotifications(false);
    setShowProfileMenu(false);
    if (pathname === "/admin") {
      setActiveAdminSection(new URLSearchParams(window.location.search).get("section") || "overview");
    }
  }, [pathname]);

  useEffect(() => {
    const syncAdminSection = () => {
      if (window.location.pathname === "/admin") {
        setActiveAdminSection(new URLSearchParams(window.location.search).get("section") || "overview");
      }
    };
    window.addEventListener("popstate", syncAdminSection);
    return () => window.removeEventListener("popstate", syncAdminSection);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setUnreadCount(0);
      setRecentNotifications([]);
      return;
    }

    api.notifications
      .unreadCount()
      .then((res) => {
        if (!cancelled) setUnreadCount(res.unreadCount);
      })
      .catch(() => {
        if (!cancelled) setUnreadCount(0);
      });

    return () => {
      cancelled = true;
    };
  }, [user, pathname]);

  useEffect(() => {
    if (!showNotifications && !showProfileMenu) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (showNotifications) {
        setShowNotifications(false);
        notificationsBtnRef.current?.focus();
      }
      if (showProfileMenu) {
        setShowProfileMenu(false);
        profileBtnRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (showNotifications && !notificationsRef.current?.contains(event.target)) {
        setShowNotifications(false);
      }
      if (showProfileMenu && !profileRef.current?.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [showNotifications, showProfileMenu]);

  const toggleNotifications = async () => {
    const next = !showNotifications;
    setShowNotifications(next);
    setShowProfileMenu(false);
    if (next && user) {
      try {
        const list = await api.notifications.list(1);
        setRecentNotifications(list.slice(0, 5));
      } catch {
        setRecentNotifications([]);
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      setUnreadCount(0);
      setRecentNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // Ignore transient errors
    }
  };

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const query = searchQuery.trim();
    router.push(query ? `/discover?search=${encodeURIComponent(query)}` : "/discover");
  };

  const navLinks = user
    ? [
        { href: "/discover", label: "Discover", icon: Compass },
        { href: "/exchanges", label: "Exchanges", icon: ArrowLeftRight },
        { href: "/messages", label: "Messages", icon: MessageSquare },
        { href: "/community", label: "Community", icon: Users },
        ...(["admin", "owner"].includes(user.role)
          ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }]
          : isCmsAdminRole(user.role)
            ? [{ href: "/admin/cms", label: "CMS", icon: BookOpen }]
            : []),
      ]
    : [
        { href: "/about", label: "About", icon: BookOpen },
        { href: "/services", label: "Services", icon: Compass },
        { href: "/blog", label: "Blog", icon: BookOpen },
        { href: "/contact", label: "Contact", icon: MessageSquare },
      ];

  const isActive = (href: string) => {
    const [path, query] = href.split("?");
    if (!(pathname === path || pathname.startsWith(`${path}/`))) return false;
    if (!query) return pathname === path;
    const section = new URLSearchParams(query).get("section");
    return activeAdminSection === section;
  };

  const navLinkClass = (active: boolean) =>
    `flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 xl:px-2.5 ${
      active
        ? "bg-red-50 text-[#b71920] dark:bg-[#2d1a1f] dark:text-[#ff858a]"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#c3ccd7] dark:hover:bg-[#202733] dark:hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-[#2b3442] dark:bg-[#171c26]/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-4 lg:gap-6">
          <Link
            href={user ? "/dashboard" : "/"}
            className="flex shrink-0 items-center gap-1.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 sm:gap-2"
            aria-label="SkillBarter home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#d31d24] text-white shadow-sm sm:h-9 sm:w-9">
              <Repeat aria-hidden="true" className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-[#f2f5f8] sm:text-xl">
              SkillBarter
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={navLinkClass(active)}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <ProductNavigation />
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {user && (
            <form onSubmit={handleSearchSubmit} className="relative hidden 2xl:block">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <label htmlFor="navbar-skill-search" className="sr-only">
                Search skills or members
              </label>
              <input
                id="navbar-skill-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search skills..."
                className="h-9 w-44 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#d31d24] focus:bg-white focus:outline-none dark:border-[#354050] dark:bg-[#1b222d] dark:text-[#edf2f7]"
              />
            </form>
          )}

          {installButton}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            title={theme === "light" ? "Dark mode" : "Light mode"}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#c3ccd7] dark:hover:bg-[#202733] dark:hover:text-white sm:p-2"
          >
            {theme === "light" ? <Moon aria-hidden="true" className="h-4 w-4 sm:h-4 sm:w-4" /> : <Sun aria-hidden="true" className="h-4 w-4 sm:h-4 sm:w-4" />}
          </button>

          <div className="hidden items-center gap-2.5 lg:flex">
            {user ? (
            <>
              {/* Notifications Dropdown */}
              <div ref={notificationsRef} className="relative">
                <button
                  ref={notificationsBtnRef}
                  type="button"
                  onClick={() => void toggleNotifications()}
                  aria-expanded={showNotifications}
                  aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
                  className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#c3ccd7] dark:hover:bg-[#202733]"
                >
                  <Bell aria-hidden="true" className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div
                    role="region"
                    aria-label="Recent notifications"
                    className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-[#2b3442] dark:bg-[#171c26]"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-[#2b3442]">
                      <span className="text-xs font-bold text-slate-900 dark:text-[#f2f5f8]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleMarkAllRead()}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#b71920] hover:underline dark:text-[#ff858a]"
                        >
                          <CheckCheck aria-hidden="true" className="h-3.5 w-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-[#2b3442]">
                      {recentNotifications.length === 0 ? (
                        <p className="p-6 text-center text-xs text-slate-500">No notifications yet.</p>
                      ) : (
                        recentNotifications.map((item) => (
                          <Link
                            key={item.id}
                            href={item.link || "/notifications"}
                            onClick={() => setShowNotifications(false)}
                            className={`block px-4 py-3 text-xs hover:bg-slate-50 dark:hover:bg-[#202733] ${
                              item.read ? "text-slate-600 dark:text-[#aab4c2]" : "bg-red-50/40 font-semibold text-slate-900 dark:bg-[#2b2022] dark:text-white"
                            }`}
                          >
                            <p className="truncate">{item.title}</p>
                            <p className="mt-0.5 line-clamp-2 font-normal text-slate-500 dark:text-[#c3ccd7]">{item.message}</p>
                          </Link>
                        ))
                      )}
                    </div>
                    <Link
                      href="/notifications"
                      onClick={() => setShowNotifications(false)}
                      className="block border-t border-slate-100 py-2.5 text-center text-xs font-semibold text-[#b71920] hover:bg-slate-50 dark:border-[#2b3442] dark:text-[#ff858a] dark:hover:bg-[#202733]"
                    >
                      View all notifications
                    </Link>
                  </div>
                )}
              </div>

              {/* Profile Menu */}
              <div ref={profileRef} className="relative border-l border-slate-200 pl-2 dark:border-[#2b3442]">
                <button
                  ref={profileBtnRef}
                  type="button"
                  onClick={() => {
                    setShowProfileMenu((v) => !v);
                    setShowNotifications(false);
                  }}
                  aria-expanded={showProfileMenu}
                  className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#edf2f7] dark:hover:bg-[#202733]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700 dark:bg-[#27303d] dark:text-[#f2f5f8]">
                    {user.displayName.charAt(0).toUpperCase()}
                  </span>
                  <span>{user.displayName.split(" ")[0]}</span>
                  <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-[#2b3442] dark:bg-[#171c26]">
                    <div className="border-b border-slate-100 px-4 py-3 dark:border-[#2b3442]">
                      <p className="truncate text-xs font-bold text-slate-900 dark:text-[#f2f5f8]">{user.displayName}</p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-[#aab4c2]">{user.email}</p>
                    </div>
                    <div className="p-1.5 text-xs">
                      <Link
                        href={`/profile/${user.id}`}
                        onClick={() => setShowProfileMenu(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 dark:text-[#c3ccd7] dark:hover:bg-[#202733]"
                      >
                        <UserIcon aria-hidden="true" className="h-4 w-4" /> My Profile
                      </Link>
                      <Link
                        href="/settings"
                        onClick={() => setShowProfileMenu(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 dark:text-[#c3ccd7] dark:hover:bg-[#202733]"
                      >
                        <Settings aria-hidden="true" className="h-4 w-4" /> Settings
                      </Link>
                      {["admin", "owner"].includes(user.role) && (
                        <Link
                          href="/admin"
                          onClick={() => setShowProfileMenu(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 font-medium text-[#b71920] hover:bg-red-50 dark:text-[#ff858a] dark:hover:bg-[#2b2022]"
                        >
                          <ShieldCheck aria-hidden="true" className="h-4 w-4" /> Admin Console
                        </Link>
                      )}
                      {isCmsAdminRole(user.role) && (
                        <Link
                          href="/admin/cms"
                          onClick={() => setShowProfileMenu(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 font-medium text-[#b71920] hover:bg-red-50 dark:text-[#ff858a] dark:hover:bg-[#2b2022]"
                        >
                          <BookOpen aria-hidden="true" className="h-4 w-4" /> Website CMS
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileMenu(false);
                          void logout();
                        }}
                        className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-slate-100 px-3 py-2 text-left font-semibold text-rose-600 hover:bg-rose-50 dark:border-[#2b3442] dark:text-rose-400 dark:hover:bg-[#2a171c]"
                      >
                        <LogOut aria-hidden="true" className="h-4 w-4" /> Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#c3ccd7] dark:hover:text-white"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#d31d24] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2"
              >
                Get Started
              </Link>
            </div>
          )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-0.5 lg:hidden">
            {user && (
              <Link
                href="/notifications"
                aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
                className="relative rounded-lg p-1.5 text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#c3ccd7] sm:p-2"
              >
                <Bell aria-hidden="true" className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="rounded-lg p-1.5 text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#edf2f7] sm:p-2"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="skillbarter-mobile-menu"
            >
              {mobileMenuOpen ? <X aria-hidden="true" className="h-6 w-6" /> : <Menu aria-hidden="true" className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="skillbarter-mobile-menu"
          aria-label="Mobile navigation"
          className="max-h-[calc(100vh-64px)] space-y-1 overflow-y-auto border-t border-slate-200 bg-white px-4 pb-4 pt-2 dark:border-[#2b3442] dark:bg-[#171c26] lg:hidden"
        >
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              onClick={() => {
                const section = new URLSearchParams(item.href.split("?")[1] || "").get("section");
                if (section) setActiveAdminSection(section);
                setMobileMenuOpen(false);
              }}
              className={`block rounded-lg px-3 py-2 text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 ${
                isActive(item.href)
                  ? "bg-red-50 text-[#b71920] dark:bg-[#2d1a1f] dark:text-[#ff858a]"
                  : "text-slate-700 hover:bg-slate-100 dark:text-[#c3ccd7] dark:hover:bg-[#202733]"
              }`}
            >
              {item.label}
            </Link>
          ))}
          {user ? (
            <>
              <Link
                href={`/profile/${user.id}`}
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#c3ccd7] dark:hover:bg-[#202733]"
              >
                My Profile
              </Link>
              <Link
                href="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-[#c3ccd7] dark:hover:bg-[#202733]"
              >
                Settings
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void logout();
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-base font-medium text-rose-600 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:text-rose-400"
              >
                Log Out
              </button>
            </>
          ) : (
            <div className="space-y-2 border-t border-slate-200 pt-2 dark:border-[#2b3442]">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full rounded-lg border border-slate-300 py-2 text-center text-sm font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:border-[#354050] dark:text-[#edf2f7]"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full rounded-lg bg-[#d31d24] py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2"
              >
                Get Started
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
