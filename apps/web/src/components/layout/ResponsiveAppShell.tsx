"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Home, PlusCircle, ShieldCheck, Trophy, User, Users } from "lucide-react";
import { Select } from "@/components/ui/primitives";
import { usePreviewStore, type ScreenSimulateState } from "@/context/PreviewStoreContext";

const PRIMARY_NAV = [
  { href: "/", label: "Home", mobileLabel: "Home", icon: Home },
  { href: "/leaderboards", label: "Leaderboards", mobileLabel: "Ranks", icon: Trophy },
  { href: "/add-activity", label: "Add Activity", mobileLabel: "Add", icon: PlusCircle },
  { href: "/squad", label: "Squad", mobileLabel: "Squad", icon: Users },
  { href: "/profile", label: "Profile", mobileLabel: "Profile", icon: User }
] as const;

const SECONDARY_ENV_NAV = [
  { href: "/welcome", label: "Public Website", icon: Globe },
  { href: "/admin", label: "Admin Console", icon: ShieldCheck }
] as const;

const SIM_STATES: ScreenSimulateState[] = ["ready", "skeleton", "empty", "error"];

export function ResponsiveAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { screenState, setScreenState, activeSquad, squads, setActiveSquadId } = usePreviewStore();

  return (
    <div className="min-h-screen bg-canvas text-slate-100 md:flex">
      {/* Sticky Full-Viewport Desktop Sidebar (Fits cleanly within 768–900px height) */}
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
              <div className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Environments
              </div>
              {SECONDARY_ENV_NAV.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex h-9 items-center gap-3 rounded-xl px-3 text-xs font-medium transition ${
                      active
                        ? "bg-improve-muted text-improve-bright"
                        : "text-slate-400 hover:bg-canvas-subtle hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Always-Visible UI State Simulator Dock */}
        <div className="mt-4 rounded-xl border border-white/[0.08] bg-canvas p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Preview UI State
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1">
            {SIM_STATES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setScreenState(st)}
                className={`h-7 rounded-lg px-2 text-[11px] font-semibold capitalize transition ${
                  screenState === st
                    ? "bg-consistency text-slate-950"
                    : "bg-canvas-elevated text-slate-400 hover:text-white"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content Area — Locked Container Rail */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-white/[0.08] bg-canvas-elevated/80 backdrop-blur">
          <div className="mx-auto flex h-10 w-full max-w-6xl items-center justify-between gap-2 px-4 text-xs text-slate-400 md:px-8">
            <span className="truncate">
              <strong className="text-consistency-bright">Preview Mode</strong>{" "}
              <span className="hidden sm:inline">
                — Sample dataset isolated from production DB • Live XP rules from{" "}
                <code>@fitduel/shared</code>
              </span>
            </span>
            <div className="flex shrink-0 items-center gap-3 md:hidden">
              <Link href="/welcome" className="font-medium text-slate-300 hover:text-white">
                Website
              </Link>
              <span className="text-slate-600">•</span>
              <Link href="/admin" className="font-medium text-slate-300 hover:text-white">
                Admin
              </Link>
            </div>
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
