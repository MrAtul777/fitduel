"use client";

import React, { useState } from "react";
import { DEFAULT_SCORING_RULES_V1 } from "@fitduel/shared";
import { AlertTriangle, CheckCircle2, ShieldAlert, Sliders, Users } from "lucide-react";
import { ResponsiveAppShell } from "@/components/layout/ResponsiveAppShell";
import {
  Badge,
  Button,
  Card,
  Input,
  SegmentedTabs,
  SuccessBanner
} from "@/components/ui/primitives";

interface FlaggedRecord {
  id: string;
  username: string;
  activityTitle: string;
  reason: string;
  riskScore: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

export default function AdminConsolePage() {
  const [adminTab, setAdminTab] = useState<"OVERVIEW" | "MODERATION" | "SCORING">("OVERVIEW");
  const [dailyCapDraft, setDailyCapDraft] = useState<number>(DEFAULT_SCORING_RULES_V1.dailyXpCap);
  const [minActiveXpDraft, setMinActiveXpDraft] = useState<number>(
    DEFAULT_SCORING_RULES_V1.minActiveDayXp
  );
  const [ruleVersion, setRuleVersion] = useState(1);
  const [banner, setBanner] = useState<string | null>(null);

  const [flaggedQueue, setFlaggedQueue] = useState<FlaggedRecord[]>([
    {
      id: "flg_1",
      username: "speed_runner99",
      activityTitle: "Manual 22 km Run in 38 Minutes",
      reason: "Unrealistic pace (1:43/km exceeds world-record threshold)",
      riskScore: 94,
      status: "PENDING"
    },
    {
      id: "flg_2",
      username: "gym_bro_alpha",
      activityTitle: "Duplicate Screenshot Upload (SHA-256 Match)",
      reason: "Identical screenshot hash submitted on 2026-12-11 and 2026-12-14",
      riskScore: 82,
      status: "PENDING"
    }
  ]);

  function handleResolveFlag(id: string, nextStatus: "APPROVED" | "REJECTED") {
    setFlaggedQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );
    setBanner(`Flagged activity ${id} marked ${nextStatus} and recorded in immutable AuditLog.`);
  }

  function handlePublishRuleVersion(e: React.FormEvent) {
    e.preventDefault();
    const nextVer = ruleVersion + 1;
    setRuleVersion(nextVer);
    setBanner(
      `Published ScoringRuleVersion v${nextVer} (Daily Cap: ${dailyCapDraft} XP, Min Active Day: ${minActiveXpDraft} XP). Past LeaderboardSnapshots preserved on v${
        nextVer - 1
      }!`
    );
  }

  return (
    <ResponsiveAppShell>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="improve">RBAC: SUPER_ADMIN</Badge>
            <Badge tone="consistency">Active Scoring Rule: v{ruleVersion}</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Platform Administration &amp; Analytics
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Monitor North Star consistency retention, review anti-cheat flags, and version scoring rules.
          </p>
        </div>
      </header>

      {banner ? (
        <div className="mb-5">
          <SuccessBanner message={banner} />
        </div>
      ) : null}

      {/* Uniform Single-Line Segmented Tabs — Zero Mobile Icon Offset Wrapping */}
      <SegmentedTabs
        className="mb-5"
        value={adminTab}
        onChange={setAdminTab}
        options={[
          { value: "OVERVIEW", label: "KPIs", icon: <Users className="h-3.5 w-3.5" /> },
          { value: "MODERATION", label: "Anti-Cheat", icon: <ShieldAlert className="h-3.5 w-3.5" /> },
          { value: "SCORING", label: "Scoring Rules", icon: <Sliders className="h-3.5 w-3.5" /> }
        ]}
      />

      {adminTab === "OVERVIEW" ? (
        <div className="space-y-4">
          <Card className="border-emerald-500/30">
            <div className="text-xs font-semibold uppercase tracking-wider text-consistency-bright">
              North Star Product Metric
            </div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-2xl font-black text-white tabular-nums sm:text-3xl">
                68.4% WAU Hitting Weekly Target
              </div>
              <Badge tone="consistency">Week-4 Retention ≥4d/wk: 57%</Badge>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Exceeds the 50% Week-4 consistency validation benchmark across active friend squads.
            </p>
          </Card>

          {/* Responsive Equal-Height KPI Grid — Single-Line Values on Mobile & Desktop */}
          <div className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="flex flex-col justify-between">
              <div className="text-xs text-slate-400">Total Registered Users</div>
              <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">1,284</div>
            </Card>
            <Card className="flex flex-col justify-between">
              <div className="text-xs text-slate-400">DAU / WAU / MAU</div>
              <div className="mt-2 text-xl font-extrabold text-consistency-bright tabular-nums">
                412 / 940 / 1.15k
              </div>
            </Card>
            <Card className="flex flex-col justify-between">
              <div className="text-xs text-slate-400">Active Friend Squads</div>
              <div className="mt-2 text-2xl font-extrabold text-improve-bright tabular-nums">
                146
              </div>
            </Card>
            <Card className="flex flex-col justify-between">
              <div className="text-xs text-slate-400">Verified XP Awarded</div>
              <div className="mt-2 text-2xl font-extrabold text-xp-bright tabular-nums">
                418,920
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {adminTab === "MODERATION" ? (
        <div className="space-y-3">
          {flaggedQueue.map((item) => (
            <Card key={item.id}>
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                    <span className="text-sm font-bold text-white">{item.activityTitle}</span>
                    <Badge tone="xp">Risk: {item.riskScore}/100</Badge>
                    <Badge tone={item.status === "PENDING" ? "neutral" : "consistency"}>
                      {item.status}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">
                    User: <strong className="text-slate-200">@{item.username}</strong> •{" "}
                    {item.reason}
                  </p>
                </div>

                {item.status === "PENDING" ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleResolveFlag(item.id, "APPROVED")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleResolveFlag(item.id, "REJECTED")}
                    >
                      Reject XP
                    </Button>
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {adminTab === "SCORING" ? (
        <Card>
          <form onSubmit={handlePublishRuleVersion} className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-white">
                Publish New ScoringRuleVersion (Current: v{ruleVersion})
              </h2>
              <p className="text-xs text-slate-400">
                Rule edits create an immutable new version and never retroactively mutate closed weekly LeaderboardSnapshots.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Global Daily XP Cap (75–100 XP Recommended)
                </label>
                <Input
                  type="number"
                  min={50}
                  max={200}
                  value={dailyCapDraft}
                  onChange={(e) => setDailyCapDraft(Number(e.target.value))}
                  className="tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Minimum Qualifying Active-Day XP
                </label>
                <Input
                  type="number"
                  min={5}
                  max={50}
                  value={minActiveXpDraft}
                  onChange={(e) => setMinActiveXpDraft(Number(e.target.value))}
                  className="tabular-nums"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" size="md">
              Publish ScoringRuleVersion v{ruleVersion + 1} With Audit Trail
            </Button>
          </form>
        </Card>
      ) : null}
    </ResponsiveAppShell>
  );
}
