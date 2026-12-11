"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Settings,
  Sun,
  Target,
  Timer,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatMsAsClock } from "@/lib/timer/engine";
import { ErrorBanner, PageSkeleton } from "@/components/ui/Primitives";

interface NavGroup {
  label: string;
  items: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Learn",
    items: [
      { href: "/planner", label: "Study Planner", icon: Calendar },
      { href: "/topics", label: "Learning Topics", icon: BookOpen },
      { href: "/notes", label: "Notes", icon: FileText },
    ],
  },
  {
    label: "Practice",
    items: [
      { href: "/practice", label: "Practice Log", icon: ClipboardList },
      { href: "/timer", label: "Smart Practice Timer", icon: Timer },
      { href: "/tryout", label: "Tryout Tracker", icon: Target },
    ],
  },
  {
    label: "Analyze",
    items: [
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/mistakes", label: "Mistake Journal", icon: AlertTriangle },
      { href: "/review", label: "Review Center", icon: RotateCcw },
    ],
  },
  {
    label: "System",
    items: [{ href: "/settings", label: "Settings", icon: Settings }],
  },
];

function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="2"
        y="2"
        width="24"
        height="24"
        rx="6"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path d="M9 19V11M14 19V8M19 19V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="14" cy="8" r="2" fill="#bfff5a" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    authLoading,
    logout,
    loading,
    loadError,
    retryLoad,
    syncStatus,
    resolvedTheme,
    setTheme,
    activeTimer,
    timerRemainingMs,
    toasts,
    dismissToast,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAuthPage = pathname === "/login" || pathname === "/register";

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isAuthPage && !authLoading && !user) {
      router.replace("/login");
    }
  }, [isAuthPage, authLoading, user, router]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  const syncLabel: Record<typeof syncStatus, string> = {
    idle: "Siap",
    saving: "Menyimpan...",
    saved: "Tersimpan",
    offline: "Mode lokal (offline)",
    error: "Gagal sinkronisasi",
  };

  const isTimerLive =
    activeTimer && (activeTimer.status === "RUNNING" || activeTimer.status === "PAUSED");

  const isFocusRoute = pathname === "/timer" && isTimerLive;

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {!isCollapsed ? (
            <p className="eyebrow px-3 mb-2">{group.label}</p>
          ) : (
            <div className="h-px my-2 mx-2" style={{ backgroundColor: "var(--divider)" }} />
          )}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    aria-label={isCollapsed ? item.label : undefined}
                    title={isCollapsed ? item.label : undefined}
                    className="relative flex items-center gap-3 min-h-[44px] px-3 rounded-[44px] text-sm transition-colors"
                    style={{
                      backgroundColor: active ? "var(--surface-nested)" : "transparent",
                      color: active ? "var(--text-primary)" : "var(--text-secondary)",
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-full"
                        style={{ backgroundColor: "var(--color-cobalt-signal)" }}
                      />
                    ) : null}
                    <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden={true} />
                    {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  if (isAuthPage) {
    return <>{children}</>;
  }

  if (authLoading || !user) {
    return (
      <div className="min-h-screen blueprint-canvas flex items-center justify-center p-6">
        <div className="instrument-card p-6 max-w-sm w-full text-center space-y-2" aria-busy="true">
          <p className="eyebrow">SKD LAB</p>
          <p className="text-sm font-medium">
            {authLoading ? "Memeriksa sesi akun..." : "Mengarahkan ke halaman masuk..."}
          </p>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen flex blueprint-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 btn-primary px-4 py-2 text-sm"
      >
        Lompat ke konten utama
      </a>

      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex flex-col shrink-0 border-r sticky top-0 h-screen transition-[width] duration-150"
        style={{
          width: collapsed ? 76 : 248,
          backgroundColor: "var(--surface-card)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div
          className="h-16 px-4 flex items-center justify-between border-b"
          style={{ borderColor: "var(--divider)" }}
        >
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <BrandMark />
            {!collapsed ? (
              <div className="min-w-0">
                <span className="block text-base font-semibold tracking-tight truncate">
                  SKD Lab
                </span>
                <span
                  className="block text-[11px] truncate"
                  style={{ color: "var(--text-muted)", fontFamily: "var(--font-ibm-plex-mono)" }}
                >
                  CPNS Instrument
                </span>
              </div>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-full hover:opacity-80"
            style={{ color: "var(--text-secondary)" }}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {renderNavLinks(collapsed)}

        <div
          className="p-3 border-t text-xs space-y-2.5"
          style={{ borderColor: "var(--divider)", color: "var(--text-muted)" }}
        >
          {!collapsed ? (
            <>
              <div className="px-2">
                <p className="text-xs font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                  {user.name}
                </p>
                <p className="text-[11px] truncate">{user.email}</p>
              </div>
              <div className="flex items-center justify-between px-2">
                <span style={{ fontFamily: "var(--font-ibm-plex-mono)" }}>
                  {syncLabel[syncStatus]}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                  style={{ color: "var(--status-negative)" }}
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar dari akun"
              title="Keluar"
              className="w-full min-h-[36px] inline-flex items-center justify-center rounded-full"
              style={{ color: "var(--status-negative)" }}
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          style={{ backgroundColor: "rgb(10 13 22 / 0.56)" }}
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <div
            className="w-72 max-w-[85vw] h-full flex flex-col border-r"
            style={{
              backgroundColor: "var(--surface-raised)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div
              className="h-16 px-4 flex items-center justify-between border-b"
              style={{ borderColor: "var(--divider)" }}
            >
              <Link href="/" className="flex items-center gap-2.5">
                <BrandMark />
                <span className="text-base font-semibold">SKD Lab</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavLinks(false)}
            <div
              className="p-4 border-t flex items-center justify-between gap-2"
              style={{ borderColor: "var(--divider)" }}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{user.name}</p>
                <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary px-3 min-h-[38px] inline-flex items-center gap-1.5 text-xs shrink-0"
                style={{ color: "var(--status-negative)" }}
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="sticky top-0 z-30 h-16 px-4 md:px-6 flex items-center justify-between gap-3 border-b"
          style={{
            backgroundColor: "var(--surface-card)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-label="Buka menu navigasi"
              className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-3 rounded-full border text-sm font-medium"
              style={{ borderColor: "var(--border-control)", color: "var(--text-primary)" }}
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
              <span>Menu</span>
            </button>
            <div className="min-w-0">
              <p
                className="text-xs truncate"
                style={{ color: "var(--text-muted)", fontFamily: "var(--font-ibm-plex-mono)" }}
              >
                {new Intl.DateTimeFormat("id-ID", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }).format(new Date())}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Persistent active timer indicator (DESIGN.md Section 5) */}
            {isTimerLive && !isFocusRoute ? (
              <Link
                href="/timer"
                className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-full border text-xs font-medium"
                style={{
                  backgroundColor:
                    activeTimer.status === "PAUSED" ? "var(--tint-caution)" : "var(--tint-info)",
                  borderColor:
                    activeTimer.status === "PAUSED"
                      ? "var(--status-caution)"
                      : "var(--status-info)",
                  color:
                    activeTimer.status === "PAUSED"
                      ? "var(--status-caution)"
                      : "var(--status-info)",
                }}
              >
                <Timer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="timer-digits font-semibold">
                  {formatMsAsClock(timerRemainingMs)}
                </span>
                <span className="hidden sm:inline truncate max-w-[140px]">
                  {activeTimer.status === "PAUSED" ? "Dijeda" : activeTimer.topicName}
                </span>
                <span className="underline">Kembali</span>
              </Link>
            ) : null}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"
              }
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full border"
              style={{
                borderColor: "var(--border-control)",
                backgroundColor: "var(--surface-raised)",
                color: "var(--text-primary)",
              }}
            >
              {resolvedTheme === "dark" ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-6 md:py-8"
        >
          {loadError ? (
            <ErrorBanner message={loadError} onRetry={retryLoad} />
          ) : loading ? (
            <PageSkeleton />
          ) : (
            children
          )}
        </main>
      </div>

      {/* Toast notifications */}
      {toasts.length > 0 ? (
        <div
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-sm"
              style={{
                backgroundColor: "var(--surface-raised)",
                borderColor: "var(--border-control)",
                color: "var(--text-primary)",
                boxShadow: "var(--shadow-raised)",
              }}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi"
                className="p-1 rounded-full"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
