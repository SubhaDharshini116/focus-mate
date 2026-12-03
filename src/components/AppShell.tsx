"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Zap,
  LayoutDashboard,
  CheckCircle2,
  Timer,
  Flag,
  TrendingUp,
  CalendarDays,
  Sparkles,
  Menu,
  X,
  LogOut,
  AlertCircle,
  RefreshCw,
  UploadCloud,
  Loader2,
} from "lucide-react";
import { useFocusMate } from "@/context/FocusMateContext";
import { ConfirmModal } from "@/components/ConfirmModal";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tasks", label: "My Tasks", icon: CheckCircle2 },
  { href: "/focus-room", label: "Focus Room", icon: Timer },
  { href: "/goals", label: "My Goals", icon: Flag },
  { href: "/insights", label: "Insights", icon: TrendingUp },
  { href: "/daily-planner", label: "Daily Planner", icon: CalendarDays },
];

const DAILY_BOOSTS = [
  "You're doing great! Keep moving towards your goals.",
  "Small 25-minute blocks build extraordinary momentum.",
  "Protect your focus window — one task at a time.",
  "Progress over perfection. Celebrate each completed step!",
];

export function AppShell({
  children,
  variant = "default",
}: {
  children: React.ReactNode;
  variant?: "default" | "focus";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    authUser,
    state,
    dataLoading,
    dataError,
    refreshData,
    hasPendingLocalMigration,
    migratingLocalData,
    importLocalStorageToSupabase,
    dismissLocalMigration,
    signOut,
    timer,
    toast,
    dismissToast,
  } = useFocusMate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [boostIdx, setBoostIdx] = useState(0);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const mins = String(Math.floor(timer.remainingSeconds / 60)).padStart(
    2,
    "0"
  );
  const secs = String(timer.remainingSeconds % 60).padStart(2, "0");

  const displayName =
    state.profile?.fullName ||
    (authUser?.user_metadata?.full_name as string | undefined) ||
    authUser?.email?.split("@")[0] ||
    "Focus Mate User";
  const displaySubtitle = state.profile?.email || authUser?.email || "Synced Account";

  async function handleConfirmLogout() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col gap-gutter-xl">
        {/* Brand */}
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-gutter-sm px-gutter-xs"
        >
          <div className="w-10 h-10 rounded-md bg-gradient-to-br from-royal-purple to-deep-purple flex items-center justify-center text-pure-white shadow-sm shrink-0">
            <Zap className="w-5 h-5 fill-current" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-title-lg text-deep-purple leading-tight">
              Focus Mate
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant leading-tight">
              Plan. Focus. Achieve.
            </span>
          </div>
        </Link>

        {/* Primary Navigation */}
        <nav aria-label="Primary navigation" className="flex flex-col gap-gutter-xs">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "flex items-center gap-gutter-md px-gutter-md py-3 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-nav text-nav-item shadow-sm"
                    : "flex items-center gap-gutter-md px-gutter-md py-3 rounded-md text-dark-navy hover:bg-light-primary-soft hover:text-royal-purple font-nav text-nav-item transition-colors duration-150"
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.href === "/focus-room" && timer.isRunning && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-label tabular-nums ${
                      isActive
                        ? "bg-pure-white/20 text-pure-white"
                        : "bg-teal-container text-on-teal-container"
                    }`}
                  >
                    {mins}:{secs}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Motivational Card & User Profile */}
      <div className="flex flex-col gap-gutter-md pt-gutter-lg">
        <button
          type="button"
          onClick={() => setBoostIdx((i) => (i + 1) % DAILY_BOOSTS.length)}
          title="Click for another daily boost"
          className="text-left rounded-lg bg-light-primary-soft p-gutter-md border border-light-outline-variant flex flex-col gap-gutter-xs hover:border-lavender transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-gutter-xs text-royal-purple">
            <Sparkles className="w-4 h-4 fill-current" />
            <span className="font-label text-label-md">Daily Boost</span>
          </div>
          <p className="font-body text-body-sm text-deep-purple text-pretty">
            {DAILY_BOOSTS[boostIdx]}
          </p>
        </button>

        <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <Image
              src="/images/avatar_maya.jpg"
              alt={displayName}
              width={44}
              height={44}
              className="w-11 h-11 rounded-full object-cover border-2 border-lavender shrink-0"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-md text-dark-navy truncate">
                {displayName}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                {displaySubtitle}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            title="Sign out"
            aria-label="Sign out"
            className="w-8 h-8 rounded-DEFAULT bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const wrapperBg =
    variant === "focus"
      ? "bg-gradient-to-br from-soft-lavender via-light-surface-container-low to-light-surface-container-high"
      : "bg-light-background";

  const toastBg =
    toast?.tone === "error"
      ? "bg-light-error text-pure-white border-pure-white/20"
      : toast?.tone === "warning"
        ? "bg-warm-orange text-pure-white border-pure-white/20"
        : "bg-deep-purple text-pure-white border-lavender/30";

  return (
    <div className={`min-h-screen flex flex-col lg:flex-row ${wrapperBg}`}>
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-pure-white/95 backdrop-blur-xs border-b border-light-outline-variant px-gutter-md py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded-md bg-gradient-to-br from-royal-purple to-deep-purple flex items-center justify-center text-pure-white shadow-sm">
            <Zap className="w-5 h-5 fill-current" />
          </div>
          <span className="font-headline text-title-lg text-deep-purple">
            Focus Mate
          </span>
        </Link>
        <div className="flex items-center gap-gutter-sm">
          {timer.isRunning && (
            <Link
              href="/focus-room"
              className="px-2.5 py-1 rounded-full bg-teal-container text-on-teal-container font-label text-label-md tabular-nums"
            >
              {mins}:{secs}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="w-10 h-10 rounded-DEFAULT bg-light-primary-soft text-deep-purple flex items-center justify-center cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-dark-navy/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-pure-white h-full p-gutter-lg border-r border-light-outline-variant shadow-2xl overflow-y-auto">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-4 w-9 h-9 rounded-DEFAULT bg-light-surface-container-low text-dark-navy flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Sidebar (~260px) */}
      <aside className="hidden lg:flex w-64 shrink-0 h-screen sticky top-0 bg-pure-white border-r border-light-outline-variant flex-col p-gutter-lg overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-page-margin">
        {/* Safe LocalStorage Migration Banner */}
        {hasPendingLocalMigration && (
          <div className="max-w-6xl mx-auto mb-gutter-lg rounded-xl bg-pure-white border border-lavender card-shadow p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-start gap-gutter-md">
              <div className="w-11 h-11 rounded-md bg-light-primary-soft text-royal-purple flex items-center justify-center shrink-0">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-headline text-title-lg text-dark-navy">
                  Import Local Focus Mate Data?
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  We detected tasks and goals saved locally in this browser.
                  Would you like to import them securely into your Supabase
                  account?
                </p>
              </div>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={dismissLocalMigration}
                disabled={migratingLocalData}
                className="px-4 py-2 rounded-md bg-light-surface-container-low text-dark-navy font-label text-label-md hover:bg-light-surface-container cursor-pointer"
              >
                Start Fresh
              </button>
              <button
                type="button"
                onClick={() => void importLocalStorageToSupabase()}
                disabled={migratingLocalData}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-md shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {migratingLocalData ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Importing...</span>
                  </>
                ) : (
                  <span>Import to My Account</span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Database Connection Error Banner */}
        {dataError && (
          <div
            role="alert"
            className="max-w-6xl mx-auto mb-gutter-lg rounded-xl bg-light-error-container text-light-on-error-container p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="font-body text-body-md">{dataError}</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshData()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-DEFAULT bg-pure-white text-light-error font-label text-label-md cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Initial Data Loading Indicator */}
        {dataLoading && state.tasks.length === 0 && state.goals.length === 0 ? (
          <div className="max-w-6xl mx-auto py-16 flex flex-col items-center justify-center gap-gutter-md">
            <Loader2 className="w-9 h-9 text-royal-purple animate-spin" />
            <p className="font-body text-body-md text-light-on-surface-variant">
              Syncing your Focus Mate workspace...
            </p>
          </div>
        ) : (
          children
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-gutter-sm px-gutter-md py-3 rounded-lg shadow-xl border max-w-sm ${toastBg}`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span className="font-body text-body-sm">{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="opacity-85 hover:opacity-100 ml-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <ConfirmModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => void handleConfirmLogout()}
        title="Sign Out of Focus Mate?"
        message="You will be signed out of your current session and redirected to the sign-in screen."
        confirmLabel="Sign Out"
        variant="primary"
      />
    </div>
  );
}
