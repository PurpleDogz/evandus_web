"use client";

import { Command } from "cmdk";
import { ChevronLeft, ChevronRight, LogOut, Menu, PanelLeft, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore, useState } from "react";

import { appNav } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const SIDEBAR_PREF_KEY = "evandus:sidebar-collapsed";
const SIDEBAR_PREF_EVENT = "evandus:sidebar-pref";

function subscribeToSidebarPref(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleChange = (event: Event) => {
    if (event instanceof StorageEvent && event.key && event.key !== SIDEBAR_PREF_KEY) {
      return;
    }

    onStoreChange();
  };

  window.addEventListener("storage", handleChange);
  window.addEventListener(SIDEBAR_PREF_EVENT, handleChange);

  return () => {
    window.removeEventListener("storage", handleChange);
    window.removeEventListener(SIDEBAR_PREF_EVENT, handleChange);
  };
}

function getSidebarPrefSnapshot() {
  if (typeof window === "undefined") {
    return false;
  }

  return window.localStorage.getItem(SIDEBAR_PREF_KEY) === "true";
}

export function AppShell({
  athleteName,
  children,
}: {
  athleteName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const sidebarCollapsed = useSyncExternalStore(
    subscribeToSidebarPref,
    getSidebarPrefSnapshot,
    () => false,
  );

  function toggleSidebar() {
    const nextValue = !sidebarCollapsed;
    window.localStorage.setItem(SIDEBAR_PREF_KEY, String(nextValue));
    window.dispatchEvent(new Event(SIDEBAR_PREF_EVENT));
  }

  function isNavItemActive(href: string) {
    if (pathname === href) {
      return true;
    }

    if (href === "/activities") {
      return pathname.startsWith("/activities/") && !pathname.startsWith("/activities/calendar");
    }

    return pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen bg-[#06111f] text-white">
      <div
        className={cn(
          "grid min-h-screen w-full transition-[grid-template-columns] duration-300 ease-out",
          sidebarCollapsed ? "lg:grid-cols-[96px_1fr]" : "lg:grid-cols-[280px_1fr]",
        )}
      >
        <aside className="hidden border-r border-white/10 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.18),_transparent_28%),linear-gradient(180deg,#081222_0%,#050b14_100%)] p-6 lg:block">
          <div className="space-y-10">
            <div className={cn("space-y-3", sidebarCollapsed && "space-y-5")}>
              <div className={cn("flex items-start justify-between gap-3", sidebarCollapsed && "justify-center")}>
                <div className={cn(sidebarCollapsed && "text-center")}>
                  <p className="text-xs uppercase tracking-[0.4em] text-cyan-300/80">
                    {sidebarCollapsed ? "" : "Evandus"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleSidebar}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white/65 transition hover:bg-white/6 hover:text-white"
                  aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <nav className="space-y-2">
              {appNav.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition",
                      sidebarCollapsed && "justify-center px-0",
                      active
                        ? "bg-sky-400 text-slate-950"
                        : "text-white/68 hover:bg-white/6 hover:text-white",
                    )}
                    aria-label={item.label}
                    title={item.label}
                  >
                    <Icon className="h-4 w-4" />
                    {!sidebarCollapsed ? <span>{item.label}</span> : null}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        <main className="min-w-0">
          <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-white/10 bg-[#06111f]/85 px-4 py-4 backdrop-blur lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen((value) => !value)}
              className="rounded-full border border-white/10 px-3 py-2 text-sm text-white/70 lg:hidden"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-white/45">Athlete</p>
              <p className="text-sm font-medium text-white">{athleteName}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleSidebar}
                className="hidden rounded-full border border-white/10 px-3 py-2 text-sm text-white/70 transition hover:bg-white/6 hover:text-white lg:inline-flex lg:items-center lg:gap-2"
                aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                <PanelLeft className="h-4 w-4" />
                <span>{sidebarCollapsed ? "Expand nav" : "Collapse nav"}</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="hidden rounded-full border border-white/10 px-4 py-2 text-sm text-white/70 sm:block"
              >
                Search
              </button>
              <form action="/api/auth/logout" method="post">
                <button className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-sm text-white/70 sm:px-4">
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </form>
            </div>
          </header>
          <div className="px-4 py-8 pb-28 lg:px-8 lg:pb-8">{children}</div>
        </main>
      </div>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-30 bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="mx-auto mt-16 max-w-2xl rounded-3xl border border-white/10 bg-slate-950 p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <Command className="overflow-hidden rounded-2xl">
              <Command.Input
                placeholder="Jump to dashboard, workouts, plan..."
                className="w-full border-b border-white/10 bg-transparent px-4 py-3 text-sm outline-none"
              />
              <Command.List className="max-h-80 overflow-auto p-2">
                {appNav.map((item) => (
                  <Command.Item key={item.href} asChild>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between rounded-2xl px-4 py-3 text-sm text-white/75 hover:bg-white/6"
                    >
                      <span>{item.label}</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Command.Item>
                ))}
              </Command.List>
            </Command>
          </div>
        </div>
      ) : null}

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#06111f]/92 px-2 py-2 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5 gap-1">
          {appNav
            .filter((item) => item.mobile)
            .slice(0, 5)
            .map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[11px] transition",
                    active ? "bg-sky-400 text-slate-950" : "text-white/60",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
        </div>
      </nav>
    </div>
  );
}
