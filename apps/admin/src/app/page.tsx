"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, ShieldAlert, Sliders } from "lucide-react";
import { Badge, Button, Card, ErrorState, Skeleton } from "@fitduel/ui";
import { AdminShell } from "@/components/AdminShell";
import { adminFetch } from "@/lib/adminApi";

interface OverviewResponse {
  kpis: {
    northStarWauPct: number;
    week4RetentionPct: number;
    registeredUsersCount: number;
    liveSeededUsersCount: number;
    usersHittingTargetLive: number;
    dauCount: number;
    wauCount: number;
    mauCount: number;
    activeSquadsCount: number;
    totalVerifiedXp: number;
    pendingModerationCount: number;
    activeRuleVersion: number;
    dailyXpCap: number;
    minActiveDayXp: number;
  };
  platformSettings: {
    maintenanceMode: boolean;
    allowPublicRegistration: boolean;
    announcementBanner: string;
    suspiciousActivityHoldThreshold: number;
  };
  recentAuditLogs: Array<{
    id: string;
    actorEmail: string;
    actorRole: string;
    action: string;
    entityType: string;
    entityId: string;
    reason: string;
    createdAt: string;
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<OverviewResponse>("/overview");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin overview");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminShell>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="consistency">
              Active Scoring Rule: v{data?.kpis.activeRuleVersion ?? 1}
            </Badge>
            <Badge tone={data?.platformSettings.maintenanceMode ? "danger" : "neutral"}>
              {data?.platformSettings.maintenanceMode ? "Maintenance Active" : "Platform Live"}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Executive KPIs &amp; Consistency Retention
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Real-time telemetry from <code>/api/v1/admin/overview</code>.
          </p>
        </div>

        <Button variant="outline" size="md" onClick={() => void load()}>
          <RefreshCw className="h-4 w-4" />
          <span>Refresh Metrics</span>
        </Button>
      </header>

      {loading && !data ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        </div>
      ) : null}

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      {data ? (
        <div className="space-y-5">
          <Card className="border-emerald-500/30">
            <div className="text-xs font-semibold uppercase tracking-wider text-consistency-bright">
              North Star Product Metric
            </div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-2xl font-black text-white tabular-nums sm:text-3xl">
                {data.kpis.northStarWauPct}% WAU Hitting Weekly Target
              </div>
              <Badge tone="consistency">
                Week-4 Retention ≥4d/wk: {data.kpis.week4RetentionPct}%
              </Badge>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Live DB cohort: {data.kpis.usersHittingTargetLive} of {data.kpis.liveSeededUsersCount}{" "}
              seeded local accounts currently at 100% weekly goal • Daily Cap:{" "}
              {data.kpis.dailyXpCap} XP • Min Active Day: {data.kpis.minActiveDayXp} XP.
            </p>
          </Card>

          <div className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="flex flex-col justify-between">
              <div className="text-xs text-slate-400">Registered Athletes</div>
              <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">
                {data.kpis.registeredUsersCount.toLocaleString()}
              </div>
            </Card>
            <Card className="flex flex-col justify-between">
              <div className="text-xs text-slate-400">DAU / WAU / MAU</div>
              <div className="mt-2 text-xl font-extrabold text-consistency-bright tabular-nums">
                {data.kpis.dauCount} / {data.kpis.wauCount} /{" "}
                {(data.kpis.mauCount / 1000).toFixed(2)}k
              </div>
            </Card>
            <Card className="flex flex-col justify-between">
              <div className="text-xs text-slate-400">Active Friend Squads</div>
              <div className="mt-2 text-2xl font-extrabold text-improve-bright tabular-nums">
                {data.kpis.activeSquadsCount}
              </div>
            </Card>
            <Card className="flex flex-col justify-between">
              <div className="text-xs text-slate-400">Verified XP Awarded</div>
              <div className="mt-2 text-2xl font-extrabold text-xp-bright tabular-nums">
                {data.kpis.totalVerifiedXp.toLocaleString()}
              </div>
            </Card>
          </div>

          <div className="grid items-stretch gap-4 lg:grid-cols-12">
            <Card className="flex flex-col justify-between lg:col-span-5">
              <div className="space-y-3">
                <h2 className="text-base font-bold text-white">Action Queues</h2>
                <Link
                  href="/moderation"
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-canvas p-3.5 transition hover:border-amber-500/40"
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="h-4 w-4 text-xp-bright" />
                    <div>
                      <div className="text-xs font-bold text-white">Anti-Cheat Hold Queue</div>
                      <div className="text-[11px] text-slate-400">
                        Risk threshold ≥ {data.platformSettings.suspiciousActivityHoldThreshold}/100
                      </div>
                    </div>
                  </div>
                  <Badge tone={data.kpis.pendingModerationCount > 0 ? "xp" : "consistency"}>
                    {data.kpis.pendingModerationCount} Pending
                  </Badge>
                </Link>

                <Link
                  href="/scoring-rules"
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-canvas p-3.5 transition hover:border-emerald-500/40"
                >
                  <div className="flex items-center gap-2.5">
                    <Sliders className="h-4 w-4 text-consistency-bright" />
                    <div>
                      <div className="text-xs font-bold text-white">
                        Scoring Engine Configurator
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Active v{data.kpis.activeRuleVersion} ({data.kpis.dailyXpCap} XP/day cap)
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </Link>
              </div>
            </Card>

            <Card className="lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Recent Immutable Audit Events</h2>
                <Link
                  href="/audit-logs"
                  className="text-xs font-semibold text-improve-bright hover:underline"
                >
                  Full Audit Trail →
                </Link>
              </div>
              <div className="space-y-2">
                {data.recentAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-canvas px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge tone="improve">{log.action}</Badge>
                        <span className="truncate font-semibold text-white">
                          {log.entityType} ({log.entityId})
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[11px] text-slate-400">
                        {log.actorEmail} ({log.actorRole}) • {log.reason}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-500 tabular-nums">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
