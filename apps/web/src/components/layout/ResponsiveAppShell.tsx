"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Home, LogOut, Megaphone, PlusCircle, Trophy, User, Users } from "lucide-react";
import { Badge, Button, Select, Skeleton } from "@fitduel/ui";
import { usePreviewStore } from "@/context/PreviewStoreContext";

const PRIMARY_NAV = [
  { href: "/", label: "Home", mobileLabel: "Home", icon: Home },
  { href: "/leaderboards", label: "Leaderboards", mobileLabel: "Ranks", icon: Trophy },
  { href: "/add-activity", label: "Add Activity", mobileLabel: "Add", icon: PlusCircle },
  { href: "/squad", label: "Squad", mobileLabel: "Squad", icon: Users },
  { href: "/profile", label: "Profile", mobileLabel: "Profile", icon: User }
] as const;

export function ResponsiveAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    hydrated,
    isLoading,
    isAuthenticated,
    userProfile,
    computedSummary,
    activeSquad,
    squads,
    setActiveSquadId,
    platformBanner,
    maintenanceMode,
    logout
  } = usePreviewStore();

  if (!hydrated || isLoading || !isAuthenticated) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-6 py-12">
        <Skeleton className="h-12 w-72" />
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-56 lg:col-span-7" />
          <Skeleton className="h-56 lg:col-span-5" />
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-slate-100 md:flex">
      {/* Production Athlete Sidebar — Zero Admin Links & Zero Developer Preview Controls */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-white/[0.08] bg-canvas-elevated px-4 py-5 md:sticky md:top-0 md:flex md:h-screen md:overflow-y-auto">
        <div>
          <div className="mb-5 px-1">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-consistency text-sm font-black text-slate-950">
                FD
              </span>
              <div>
                <div className="text-base font-bold leading-none tracking-tight text-white">
                  FitDuel
                </div>
                <div className="mt-1 text-[11px] leading-none text-slate-400">
                  Showing Up Beats Showing Off
                </div>
              </div>
            </Link>
          </div>

          {/* Squad Switcher */}
          {squads.length > 0 ? (
            <div className="mb-5">
              <label
                htmlFor="sidebar-squad-select"
                className="mb-1.5 block px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Active Squad
              </label>
              <Select
                id="sidebar-squad-select"
                controlSize="sm"
                value={activeSquad.id}
                onChange={(e) => setActiveSquadId(e.target.value)}
                className="w-full bg-canvas"
              >
                {squads.map((sq) => (
                  <option key={sq.id} value={sq.id}>
                    {sq.name} ({sq.members.length}/{sq.maxMembers})
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <nav aria-label="Main desktop navigation" className="flex flex-col gap-1">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex h-9 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                    active
                      ? "bg-consistency-muted text-consistency-bright"
                      : "text-slate-300 hover:bg-canvas-subtle hover:text-white"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      item.href === "/add-activity" && !active ? "text-xp-bright" : ""
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="my-2.5 border-t border-white/[0.08] pt-2.5">
              <Link
                href="/welcome"
                className="flex h-9 items-center gap-3 rounded-xl px-3 text-xs font-medium text-slate-400 transition hover:bg-canvas-subtle hover:text-white"
              >
                <Globe className="h-4 w-4 shrink-0" />
                <span>About FitDuel</span>
              </Link>
            </div>
          </nav>
        </div>

        {/* Authenticated Athlete Account Card */}
        <div className="mt-6 space-y-2.5 rounded-xl border border-white/[0.08] bg-canvas p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-white">{userProfile.fullName}</div>
              <div className="truncate text-[11px] text-slate-400">@{userProfile.username}</div>
            </div>
            <Badge tone="xp">Lvl {computedSummary.levelInfo.level}</Badge>
          </div>
          <Button variant="outline" size="sm" onClick={() => void logout()} className="w-full">
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {maintenanceMode || platformBanner ? (
          <div className="border-b border-emerald-500/25 bg-consistency-muted/35">
            <div className="mx-auto flex min-h-10 w-full max-w-6xl items-center justify-between gap-2 px-4 py-2 text-xs text-consistency-bright md:px-8">
              <div className="flex items-center gap-2">
                <Megaphone className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {maintenanceMode
                    ? "Scheduled platform maintenance is active — read-only operations may occur."
                    : platformBanner}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        <div className="border-b border-white/[0.08] bg-canvas-elevated/80 px-4 py-2 backdrop-blur md:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between text-xs">
            <span className="font-bold text-white">FitDuel</span>
            <button
              type="button"
              onClick={() => void logout()}
              className="font-semibold text-slate-300 hover:text-white"
            >
              Sign Out
            </button>
          </div>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom 5-Tab Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-canvas-elevated/95 px-2 py-1.5 backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex h-12 flex-col items-center justify-center rounded-xl text-[11px] font-semibold transition ${
                  active
                    ? "bg-consistency-muted text-consistency-bright"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon
                  className={`mb-0.5 h-4 w-4 shrink-0 ${
                    item.href === "/add-activity" && !active ? "text-xp-bright" : ""
                  }`}
                />
                <span className="truncate leading-none">{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
