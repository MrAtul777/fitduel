"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  FileClock,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Users,
  UsersRound
} from "lucide-react";
import { Badge, Button, Skeleton } from "@fitduel/ui";
import { useAdminAuth } from "@/context/AdminAuthContext";

const ADMIN_NAV = [
  { href: "/", label: "Executive KPIs", mobileLabel: "KPIs", icon: Activity },
  { href: "/moderation", label: "Anti-Cheat Queue", mobileLabel: "Flags", icon: ShieldAlert },
  { href: "/users", label: "Users & RBAC", mobileLabel: "Users", icon: Users },
  { href: "/squads", label: "Squad Governance", mobileLabel: "Squads", icon: UsersRound },
  { href: "/scoring-rules", label: "Scoring Rules", mobileLabel: "Scoring", icon: Sliders },
  { href: "/audit-logs", label: "Audit Logs & Config", mobileLabel: "Audit", icon: FileClock }
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { admin, loading, logout } = useAdminAuth();

  if (loading || !admin) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-6 py-12">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-slate-100 md:flex">
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-white/[0.08] bg-canvas-elevated px-4 py-5 md:sticky md:top-0 md:flex md:h-screen md:overflow-y-auto">
        <div>
          <div className="mb-5 px-1">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-improve text-sm font-black text-white">
                FD
              </span>
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold leading-none text-white">
                  <span>FitDuel Admin</span>
                </div>
                <div className="mt-1 text-[11px] leading-none text-slate-400">
                  Isolated Governance Portal
                </div>
              </div>
            </Link>
          </div>

          <nav aria-label="Admin navigation" className="flex flex-col gap-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex h-9 items-center gap-3 rounded-xl px-3 text-xs font-semibold transition ${
                    active
                      ? "bg-improve-muted text-improve-bright"
                      : "text-slate-300 hover:bg-canvas-subtle hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 space-y-2.5 rounded-xl border border-white/[0.08] bg-canvas p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-bold text-white">{admin.fullName}</span>
            <Badge tone="improve">{admin.adminRole}</Badge>
          </div>
          <div className="truncate text-[11px] text-slate-400">{admin.email}</div>
          <Button variant="outline" size="sm" onClick={() => void logout()} className="w-full">
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out Staff Session</span>
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-white/[0.08] bg-canvas-elevated/85 backdrop-blur">
          <div className="mx-auto flex h-11 w-full max-w-6xl items-center justify-between gap-2 px-4 text-xs md:px-8">
            <div className="flex items-center gap-2 text-slate-300">
              <ShieldCheck className="h-4 w-4 text-improve-bright" />
              <span className="font-semibold text-white">RBAC Enforced</span>
              <span className="hidden text-slate-400 sm:inline">
                • Isolated Admin Cookie Scope • Every mutation recorded in immutable AuditLog
              </span>
            </div>
            <div className="flex items-center gap-2 md:hidden">
              <Badge tone="improve">{admin.adminRole}</Badge>
              <button
                type="button"
                onClick={() => void logout()}
                className="text-xs font-semibold text-slate-300 hover:text-white"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile admin navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-canvas-elevated/95 px-2 py-1.5 backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-6 gap-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex h-12 flex-col items-center justify-center rounded-xl text-[10px] font-semibold transition ${
                  active
                    ? "bg-improve-muted text-improve-bright"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="mb-0.5 h-4 w-4 shrink-0" />
                <span className="truncate leading-none">{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
