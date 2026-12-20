"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { ScoringRulesConfig } from "@fitduel/shared";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  Select,
  Skeleton,
  SuccessBanner
} from "@fitduel/ui";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminFetch } from "@/lib/adminApi";

interface RuleVersionRecord {
  versionNumber: number;
  rulesConfig: ScoringRulesConfig;
  changeReason: string;
  createdByEmail: string;
  createdAt: string;
}

export default function AdminScoringRulesPage() {
  const { admin } = useAdminAuth();
  const [active, setActive] = useState<RuleVersionRecord | null>(null);
  const [history, setHistory] = useState<RuleVersionRecord[]>([]);
  const [dailyCapDraft, setDailyCapDraft] = useState(100);
  const [minActiveXpDraft, setMinActiveXpDraft] = useState(10);
  const [scalingMode, setScalingMode] = useState<"PIECEWISE_LINEAR" | "STEP_BRACKET">(
    "PIECEWISE_LINEAR"
  );
  const [bonusMode, setBonusMode] = useState<"HIGHEST_TIER" | "CUMULATIVE">("HIGHEST_TIER");
  const [changeReason, setChangeReason] = useState("");
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<{
        activeVersion: RuleVersionRecord;
        history: RuleVersionRecord[];
      }>("/scoring-rules");
      setActive(res.activeVersion);
      setHistory(res.history);
      setDailyCapDraft(res.activeVersion.rulesConfig.dailyXpCap);
      setMinActiveXpDraft(res.activeVersion.rulesConfig.minActiveDayXp);
      setScalingMode(res.activeVersion.rulesConfig.distanceScalingMode);
      setBonusMode(res.activeVersion.rulesConfig.weeklyBonusMode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load scoring rules");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPublishing(true);
    try {
      const res = await adminFetch<{ version: RuleVersionRecord }>("/scoring-rules", {
        method: "POST",
        body: JSON.stringify({
          dailyXpCap: dailyCapDraft,
          minActiveDayXp: minActiveXpDraft,
          distanceScalingMode: scalingMode,
          weeklyBonusMode: bonusMode,
          changeReason:
            changeReason.trim() ||
            `Published v${(active?.versionNumber ?? 1) + 1} scoring update`
        })
      });
      setActive(res.version);
      setHistory((prev) => [res.version, ...prev]);
      setChangeReason("");
      setBanner(
        `Published immutable ScoringRuleVersion v${res.version.versionNumber} (${res.version.rulesConfig.dailyXpCap} XP daily cap). Athlete app updated immediately!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish rule version");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <AdminShell>
      <header className="mb-5">
        <Badge tone="consistency">
          Active Engine: v{active?.versionNumber ?? 1}
        </Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Versioned XP Scoring Engine Configurator
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Publishing creates an immutable new <code>ScoringRuleVersion</code> validated against{" "}
          <code>@fitduel/shared</code> Zod schemas without mutating closed snapshots.
        </p>
      </header>

      {banner ? (
        <div className="mb-4">
          <SuccessBanner message={banner} />
        </div>
      ) : null}

      {error ? (
        <div className="mb-4">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      ) : null}

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <form onSubmit={(e) => void handlePublish(e)} className="space-y-4">
              <h2 className="text-base font-bold text-white">
                Publish ScoringRuleVersion v{(active?.versionNumber ?? 1) + 1}
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Global Daily XP Cap (50–500 XP)
                  </label>
                  <Input
                    type="number"
                    min={50}
                    max={500}
                    required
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
                    min={1}
                    max={100}
                    required
                    value={minActiveXpDraft}
                    onChange={(e) => setMinActiveXpDraft(Number(e.target.value))}
                    className="tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Cardio Distance Scaling
                  </label>
                  <Select
                    value={scalingMode}
                    onChange={(e) =>
                      setScalingMode(e.target.value as "PIECEWISE_LINEAR" | "STEP_BRACKET")
                    }
                    className="w-full"
                  >
                    <option value="PIECEWISE_LINEAR">Piecewise Linear (Anti-Cliff)</option>
                    <option value="STEP_BRACKET">Step Bracket</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Weekly Consistency Bonus Mode
                  </label>
                  <Select
                    value={bonusMode}
                    onChange={(e) =>
                      setBonusMode(e.target.value as "HIGHEST_TIER" | "CUMULATIVE")
                    }
                    className="w-full"
                  >
                    <option value="HIGHEST_TIER">Highest Tier Only (+10/+20/+35)</option>
                    <option value="CUMULATIVE">Cumulative Tiers</option>
                  </Select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Mandatory Audit Change Reason
                </label>
                <Input
                  type="text"
                  required
                  minLength={4}
                  placeholder="e.g. Tune daily XP cap for December winter challenge"
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                isLoading={publishing}
                disabled={admin?.adminRole !== "SUPER_ADMIN"}
                className="w-full"
              >
                {admin?.adminRole === "SUPER_ADMIN"
                  ? `Publish ScoringRuleVersion v${(active?.versionNumber ?? 1) + 1} With Audit Trail`
                  : "Requires SUPER_ADMIN Role to Publish"}
              </Button>
            </form>
          </Card>

          <Card className="space-y-3 lg:col-span-5">
            <h2 className="text-base font-bold text-white">
              Immutable Rule Version History ({history.length})
            </h2>
            {history.map((ver, idx) => (
              <div
                key={ver.versionNumber}
                className="rounded-xl border border-white/[0.08] bg-canvas p-3.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <Badge tone={idx === 0 ? "consistency" : "neutral"}>
                    v{ver.versionNumber} {idx === 0 ? "(Active)" : "(Archived)"}
                  </Badge>
                  <span className="text-[11px] text-slate-500">
                    {new Date(ver.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="mt-2 font-semibold text-white tabular-nums">
                  Cap: {ver.rulesConfig.dailyXpCap} XP/day • Min Day:{" "}
                  {ver.rulesConfig.minActiveDayXp} XP • {ver.rulesConfig.distanceScalingMode}
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  {ver.changeReason} — <span>{ver.createdByEmail}</span>
                </p>
              </div>
            ))}
          </Card>
        </div>
      )}
    </AdminShell>
  );
}
