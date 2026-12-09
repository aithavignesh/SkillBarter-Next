"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import { AppPageShell } from "../../components/ui/AppPageShell";
import { ExchangeDto, NotificationDto } from "@skillbarter/shared";
import {
  Compass,
  ArrowLeftRight,
  MessageSquare,
  Award,
  Clock,
  ArrowRight,
  Plus,
  BookOpen,
  CheckCircle2,
} from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [exchanges, setExchanges] = useState<ExchangeDto[]>([]);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const dashboardRequestId = useRef(0);

  const loadDashboard = async () => {
    const requestId = ++dashboardRequestId.current;
    setLoading(true);
    setLoadError(false);
    const [exchangeResult, notificationResult] = await Promise.allSettled([
      api.exchanges.list(),
      api.notifications.list(1),
    ]);

    // Ignore responses from older requests (for example, a retry finishing first).
    if (requestId !== dashboardRequestId.current) return;

    if (exchangeResult.status === "fulfilled") {
      setExchanges(exchangeResult.value.exchanges);
    }
    if (notificationResult.status === "fulfilled") {
      setNotifications(notificationResult.value.slice(0, 3));
    }
    setLoadError(
      exchangeResult.status === "rejected" ||
      notificationResult.status === "rejected"
    );
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }

    if (user && !user.onboardingCompleted) {
      router.push("/onboarding");
      return;
    }

    if (user) {
      void loadDashboard();
    }

    return () => {
      // Invalidate any in-flight dashboard request when auth state changes or
      // this page unmounts, so stale results cannot update the next view.
      dashboardRequestId.current += 1;
    };
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-sm font-medium text-slate-500">Loading your dashboard...</div>
      </div>
    );
  }

  const activeExchanges = exchanges.filter((e) =>
    ["PENDING", "ACCEPTED", "SCHEDULED", "IN_PROGRESS"].includes(e.status)
  );

  return (
    <AppPageShell
      eyebrow="Welcome Back"
      icon={<Award aria-hidden="true" className="h-3.5 w-3.5" />}
      title={`Hello, ${user?.displayName || "Member"}!`}
      description="Ready to learn and share skills today?"
      actions={
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-center shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
            <span className="block text-base font-extrabold text-slate-900 dark:text-[#f2f5f8]">
              ★ {user?.reputationScore.toFixed(1)}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-[#aab4c2]">Reputation</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-center shadow-sm dark:border-[#2b3442] dark:bg-[#171c26]">
            <span className="block text-base font-extrabold text-slate-900 dark:text-[#f2f5f8]">
              {user?.completedExchangesCount}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-[#aab4c2]">Completed</span>
          </div>
        </div>
      }
    >
      <div className="space-y-8">
      {loadError && (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-rose-900/50 dark:bg-[#2a171c]">
          <div>
            <p className="font-semibold text-red-800 dark:text-rose-200">Some dashboard data couldn&apos;t be loaded.</p>
            <p className="mt-1 text-sm text-red-700 dark:text-rose-300">Your account is still available. Retry to load exchanges and notifications.</p>
          </div>
          <button type="button" onClick={() => { setLoading(true); void loadDashboard(); }} className="shrink-0 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2">Retry</button>
        </div>
      )}
      {/* Quick action cards */}
      <div className="sb-surface p-5 sm:p-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Link
            href="/discover"
            className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4 hover:bg-red-50 hover:border-red-200 transition-colors text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
          >
            <Compass className="h-6 w-6 text-red-700 mb-2" />
            <span className="text-sm font-bold text-slate-900">Find Matches</span>
            <span className="text-[11px] text-slate-500">Explore complementary skills</span>
          </Link>

          <Link
            href="/exchanges"
            className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4 hover:bg-red-50 hover:border-red-200 transition-colors text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
          >
            <ArrowLeftRight className="h-6 w-6 text-red-700 mb-2" />
            <span className="text-sm font-bold text-slate-900">Exchanges</span>
            <span className="text-[11px] text-slate-500">{activeExchanges.length} ongoing</span>
          </Link>

          <Link
            href="/messages"
            className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4 hover:bg-red-50 hover:border-red-200 transition-colors text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
          >
            <MessageSquare className="h-6 w-6 text-red-700 mb-2" />
            <span className="text-sm font-bold text-slate-900">Messages</span>
            <span className="text-[11px] text-slate-500">Direct peer chats</span>
          </Link>

          <Link
            href="/skills"
            className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4 hover:bg-red-50 hover:border-red-200 transition-colors text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
          >
            <BookOpen className="h-6 w-6 text-red-700 mb-2" />
            <span className="text-sm font-bold text-slate-900">My Skills</span>
            <span className="text-[11px] text-slate-500">Manage teach / learn</span>
          </Link>
        </div>
      </div>

      {/* Main Grid: Active Exchanges & Recent Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Active Exchanges */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Active Skill Exchanges</h2>
            <Link
              href="/exchanges"
              className="text-xs font-semibold text-red-700 hover:text-red-700 flex items-center gap-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
            >
              View all ({exchanges.length}) <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {activeExchanges.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <ArrowLeftRight className="mx-auto h-8 w-8 text-slate-400 mb-2" />
              <p className="text-sm font-semibold text-slate-700">No active exchanges yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Discover members teaching skills you want to learn and send your first exchange proposal!
              </p>
              <Link
                href="/discover"
                className="inline-flex items-center gap-1.5 mt-4 rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-600"
              >
                <Compass className="h-3.5 w-3.5" /> Discover Matches
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {activeExchanges.slice(0, 4).map((ex) => (
                <Link
                  key={ex.id}
                  href={`/exchanges/${ex.id}`}
                  className="block rounded-2xl border border-slate-200 bg-white p-5 hover:border-red-300 transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold bg-red-50 text-red-700">
                      {ex.status}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(ex.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-xs text-slate-500">Offered:</span>
                      <p className="font-semibold text-slate-900">{ex.offeredSkillName || "Skill"}</p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Wanted in return:</span>
                      <p className="font-semibold text-slate-900">{ex.wantedSkillName || "Skill"}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-600 line-clamp-1 italic">
                    &ldquo;{ex.proposalDescription}&rdquo;
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: Recent Notifications */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Notifications</h2>
            <Link
              href="/notifications"
              className="text-xs font-semibold text-red-700 hover:text-red-700 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
            >
              See all
            </Link>
          </div>

          {notifications.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
              No new notifications.
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.link || "/notifications"}
                  className={`block rounded-2xl border p-4 text-xs transition-colors ${
                    n.read ? "border-slate-200 bg-white text-slate-600" : "border-red-200 bg-red-50/60 text-slate-900 font-medium"
                  }`}
                >
                  <div className="font-semibold">{n.title}</div>
                  <div className="mt-1 text-slate-600 line-clamp-2">{n.message}</div>
                  <div className="mt-2 text-[10px] text-slate-400">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>
    </AppPageShell>
  );
}
