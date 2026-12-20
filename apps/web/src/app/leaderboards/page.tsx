"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_CATEGORY_META,
  type ActivityCategory,
  computeLevelProgress,
  type LeaderboardType
} from "@fitduel/shared";
import { ArrowDown, ArrowUp, Info, Minus, Share2, Trophy, X } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { ResponsiveAppShell } from "@/components/layout/ResponsiveAppShell";
import {
  AthleteRankBadge,
  Badge,
  Button,
  Card,
  ConsistencyCaseBadge,
  EmptyState,
  GameRankCrest,
  ImprovementCaseBadge,
  RankBadge,
  RoleCaseBadge,
  SegmentedTabs,
  Select
} from "@/components/ui/primitives";
import { ShareCardModal } from "@/components/share/ShareCardModal";
import { type PreviewSquadMember, usePreviewStore } from "@/context/PreviewStoreContext";

const SPORT_CATEGORIES = ACTIVITY_CATEGORIES.filter(
  (c) => ACTIVITY_CATEGORY_META[c].supportsActivityLeaderboard
);

const IMPROVEMENT_TREND_DATA = [
  { week: "W-6", baseline: 95, current: 95 },
  { week: "W-5", baseline: 102, current: 102 },
  { week: "W-4", baseline: 100, current: 112 },
  { week: "W-3", baseline: 100, current: 118 },
  { week: "W-2", baseline: 105, current: 126 },
  { week: "Last Wk", baseline: 105, current: 138 },
  { week: "This Wk", baseline: 108, current: 152 }
];

// 26-Week (6-Month) GitHub-style personal activity heatmap intensities (0..3)
const HEATMAP_WEEKS: number[][] = Array.from({ length: 26 }, (_, w) =>
  Array.from({ length: 7 }, (__, d) => {
    const seed = (w * 7 + d * 3 + 5) % 11;
    if (d === 6 && w % 2 === 0) return 0; // Healthy rest days
    if (seed <= 2) return 0;
    if (seed <= 5) return 1;
    if (seed <= 8) return 2;
    return 3;
  })
);

export default function LeaderboardsPage() {
  const {
    currentUserId,
    activeSquad,
    squads,
    setActiveSquadId,
    userProfile,
    scoringRules
  } = usePreviewStore();

  const [boardType, setBoardType] = useState<LeaderboardType>("CONSISTENCY");
  const [period, setPeriod] = useState<"DAILY" | "WEEKLY" | "MONTHLY" | "ALL_TIME">("WEEKLY");
  const [selectedSport, setSelectedSport] = useState<ActivityCategory>("RUNNING");
  const [inspectedMember, setInspectedMember] = useState<PreviewSquadMember | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (!inspectedMember) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setInspectedMember(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [inspectedMember]);

  const consistencyRows = useMemo(() => {
    const sorted = [...activeSquad.members].sort((a, b) => {
      const scoreA = Math.min(a.activeDaysThisWeek / a.weeklyTargetDays, 1);
      const scoreB = Math.min(b.activeDaysThisWeek / b.weeklyTargetDays, 1);
      return scoreB - scoreA || b.targetStreakWeeks - a.targetStreakWeeks;
    });

    let lastScore = -1;
    let lastRank = 1;
    const rows = sorted.map((m, idx) => {
      const pct = Math.min(Math.round((m.activeDaysThisWeek / m.weeklyTargetDays) * 100), 100);
      const displayPct =
        period === "MONTHLY" ? Math.min(pct + (m.targetStreakWeeks > 3 ? 4 : -3), 100) : pct;
      const rank = idx === 0 ? 1 : displayPct === lastScore ? lastRank : idx + 1;
      lastScore = displayPct;
      lastRank = rank;
      return { member: m, scorePct: displayPct, rank };
    });
    const rankOneCount = rows.filter((r) => r.rank === 1).length;
    return rows.map((r) => ({ ...r, isTiedRankOne: r.rank === 1 && rankOneCount > 1 }));
  }, [activeSquad.members, period]);

  const improvementRows = useMemo(() => {
    const unlocked = activeSquad.members
      .filter((m) => m.improvement30dPct !== null)
      .sort((a, b) => (b.improvement30dPct ?? 0) - (a.improvement30dPct ?? 0));
    const calibrating = activeSquad.members.filter((m) => m.improvement30dPct === null);
    return { unlocked, calibrating };
  }, [activeSquad.members]);

  const achievementRows = useMemo(() => {
    return [...activeSquad.members].sort((a, b) => {
      const valA =
        period === "DAILY"
          ? Math.min(Math.round(a.weeklyXp / Math.max(a.activeDaysThisWeek, 1)), 100)
          : period === "MONTHLY"
            ? a.monthlyXp
            : period === "ALL_TIME"
              ? a.allTimeXp
              : a.weeklyXp;
      const valB =
        period === "DAILY"
          ? Math.min(Math.round(b.weeklyXp / Math.max(b.activeDaysThisWeek, 1)), 100)
          : period === "MONTHLY"
            ? b.monthlyXp
            : period === "ALL_TIME"
              ? b.allTimeXp
              : b.weeklyXp;
      return valB - valA;
    });
  }, [activeSquad.members, period]);

  const sportRows = useMemo(() => {
    return [...activeSquad.members]
      .map((m) => ({
        member: m,
        value: m.categoryMetrics[selectedSport] ?? 0
      }))
      .filter((r) => r.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [activeSquad.members, selectedSport]);

  function renderRankDelta(delta: number) {
    if (delta > 0) {
      return (
        <span className="inline-flex items-center justify-end gap-0.5 text-xs font-semibold text-consistency-bright tabular-nums">
          <ArrowUp className="h-3.5 w-3.5" />
          {delta}
        </span>
      );
    }
    if (delta < 0) {
      return (
        <span className="inline-flex items-center justify-end gap-0.5 text-xs font-semibold text-rose-400 tabular-nums">
          <ArrowDown className="h-3.5 w-3.5" />
          {Math.abs(delta)}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-end text-xs text-slate-500">
        <Minus className="h-3.5 w-3.5" />
      </span>
    );
  }

  return (
    <ResponsiveAppShell>
      {/* Header with Locked 40px Select + Button Toolbar */}
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="consistency">Reset: Mon 00:00 ({userProfile.timezone})</Badge>
            <Badge tone="xp">Cap: {scoringRules.dailyXpCap} XP/day</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Four-Leaderboard Arena
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Showing up and beating your own baseline outranks raw athleticism.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select
            aria-label="Filter leaderboard by squad"
            value={activeSquad.id}
            onChange={(e) => setActiveSquadId(e.target.value)}
          >
            {squads.map((sq) => (
              <option key={sq.id} value={sq.id}>
                {sq.name}
              </option>
            ))}
          </Select>
          <Button variant="outline" size="md" onClick={() => setShareOpen(true)}>
            <Share2 className="h-4 w-4" />
            <span>Share Podium</span>
          </Button>
        </div>
      </header>

      {/* Four-Leaderboard Segmented Switcher — Uniform Height on Desktop & Mobile */}
      <SegmentedTabs
        className="mb-5"
        value={boardType}
        onChange={(next) => {
          setBoardType(next);
          if (next === "CONSISTENCY") setPeriod("WEEKLY");
        }}
        options={[
          { value: "CONSISTENCY", label: "Consistency" },
          { value: "IMPROVEMENT", label: "Improvement" },
          { value: "ACHIEVEMENT", label: "Overall XP" },
          { value: "ACTIVITY_SPECIFIC", label: "By Sport" }
        ]}
      />

      {/* 1. CONSISTENCY LEADERBOARD — Strict Fixed-Width Tabular Columns */}
      {boardType === "CONSISTENCY" ? (
        <div className="space-y-5">
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Consistency Leaderboard • {activeSquad.name}
                </h2>
                <p className="text-xs text-slate-400">
                  4/4 target and 5/5 target both earn 100% and share Co-Rank #1. Rest days never hurt you.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {(["WEEKLY", "MONTHLY"] as const).map((p) => (
                  <Button
                    key={p}
                    size="sm"
                    variant={period === p ? "primary" : "outline"}
                    onClick={() => setPeriod(p)}
                  >
                    {p === "WEEKLY" ? "This Week" : "Monthly"}
                  </Button>
                ))}
              </div>
            </div>

            {/* Column Header Strip (Desktop) */}
            <div className="mb-2 hidden grid-cols-[40px_1fr_116px_48px_68px] items-center gap-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:grid">
              <span>Rank</span>
              <span>Member</span>
              <span className="text-center">Mon–Sun</span>
              <span className="text-right">Trend</span>
              <span className="text-right">Score</span>
            </div>

            <div className="space-y-2">
              {consistencyRows.map(({ member, scorePct, rank, isTiedRankOne }) => {
                const memberLevel =
                  member.level ?? computeLevelProgress(member.allTimeXp, scoringRules).level;
                return (
                  <button
                    key={member.userId}
                    type="button"
                    onClick={() => setInspectedMember(member)}
                    className={`grid w-full grid-cols-[36px_1fr_auto] items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition hover:border-emerald-500/40 sm:grid-cols-[40px_1fr_116px_48px_68px] sm:px-4 ${
                      member.userId === currentUserId
                        ? "border-emerald-500/40 bg-consistency-muted/30"
                        : "border-white/[0.08] bg-canvas"
                    }`}
                  >
                    <RankBadge rank={rank} isTied={isTiedRankOne} />

                    <div className="flex min-w-0 items-center gap-3">
                      <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas-subtle text-xs font-bold text-white xs:flex sm:flex">
                        {member.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-white">
                            {member.name} {member.userId === currentUserId ? "(You)" : ""}
                          </span>
                          <AthleteRankBadge
                            level={memberLevel}
                            showLevel={false}
                            className="hidden sm:inline-flex"
                          />
                          <ConsistencyCaseBadge
                            activeDays={member.activeDaysThisWeek}
                            targetDays={member.weeklyTargetDays}
                            streakWeeks={member.targetStreakWeeks}
                            className="hidden md:inline-flex"
                          />
                        </div>
                        <div className="truncate text-xs text-slate-400 tabular-nums">
                          {member.activeDaysThisWeek}/{member.weeklyTargetDays} days •{" "}
                          {member.targetStreakWeeks}-wk streak
                        </div>
                      </div>
                    </div>

                    {/* Fixed 116px Mon-Sun Spark Column — Vertically Aligned Across Every Row */}
                    <div className="hidden w-[116px] items-center justify-center gap-1.5 sm:flex">
                      {member.weekDaysCompleted.map((done, i) => (
                        <span
                          key={i}
                          className={`h-3 w-3 rounded-[4px] ${
                            done ? "bg-consistency" : "bg-canvas-subtle"
                          }`}
                        />
                      ))}
                    </div>

                    {/* Fixed 48px Trend Column */}
                    <div className="hidden justify-end sm:flex">
                      {renderRankDelta(member.rankDelta)}
                    </div>

                    {/* Fixed Right-Aligned Score Column */}
                    <div className="flex flex-col items-end sm:block sm:text-right">
                      <span className="text-base font-extrabold text-consistency-bright tabular-nums sm:text-lg">
                        {scorePct}%
                      </span>
                      <span className="sm:hidden">{renderRankDelta(member.rankDelta)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Balanced 26-Week Consistency Grid + Streak & Recovery Bento Panel */}
          <Card>
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-8">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      26-Week Consistency Activity Grid
                    </h3>
                    <p className="text-xs text-slate-400">
                      Active days light up green while scheduled rest days preserve recovery.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>Rest</span>
                    <span className="h-3 w-3 rounded-[3px] border border-white/10 bg-canvas-subtle" />
                    <span className="h-3 w-3 rounded-[3px] bg-emerald-900/70" />
                    <span className="h-3 w-3 rounded-[3px] bg-emerald-600/85" />
                    <span className="h-3 w-3 rounded-[3px] bg-consistency-bright" />
                    <span>Peak</span>
                  </div>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="grid min-w-[480px] w-full grid-cols-[repeat(26,minmax(0,1fr))] gap-1.5">
                    {HEATMAP_WEEKS.map((week, wIdx) => (
                      <div key={wIdx} className="flex flex-col gap-1.5">
                        {week.map((intensity, dIdx) => {
                          const palette = [
                            "bg-canvas-subtle border-white/[0.06]",
                            "bg-emerald-900/70 border-emerald-700/40",
                            "bg-emerald-600/85 border-emerald-500/50",
                            "bg-consistency-bright border-emerald-300/60"
                          ];
                          return (
                            <div
                              key={dIdx}
                              title={`Week ${wIdx + 1}, Day ${dIdx + 1}`}
                              className={`aspect-square w-full rounded-[4px] border ${palette[intensity]}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right-Side Streak & Recovery Balance Summary */}
              <div className="grid grid-cols-3 gap-2.5 lg:col-span-4 lg:grid-cols-1">
                <div className="rounded-xl border border-white/[0.08] bg-canvas p-3">
                  <div className="text-[11px] text-slate-400">Target Streak</div>
                  <div className="mt-0.5 text-lg font-extrabold text-consistency-bright tabular-nums">
                    5 Weeks
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-canvas p-3">
                  <div className="text-[11px] text-slate-400">Active Days (6m)</div>
                  <div className="mt-0.5 text-lg font-extrabold text-white tabular-nums">
                    114 Days
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-canvas p-3">
                  <div className="text-[11px] text-slate-400">Recovery Days</div>
                  <div className="mt-0.5 text-lg font-extrabold text-slate-300 tabular-nums">
                    68 Protected
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {/* 2. PERSONAL IMPROVEMENT LEADERBOARD — Matching Rank Column For All Rows */}
      {boardType === "IMPROVEMENT" ? (
        <div className="space-y-5">
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">
                  Personal Improvement Leaderboard (Rolling 30d vs Baseline)
                </h2>
                <p className="text-xs text-slate-400">
                  Unlocks at ≥14 days &amp; ≥6 qualifying workouts • 45 XP/wk anti-sandbagging floor.
                </p>
              </div>
              <Badge tone="improve">Weekly Cap: +50%</Badge>
            </div>

            <div className="space-y-2">
              {improvementRows.unlocked.map((member, idx) => {
                const memberLevel =
                  member.level ?? computeLevelProgress(member.allTimeXp, scoringRules).level;
                return (
                  <button
                    key={member.userId}
                    type="button"
                    onClick={() => setInspectedMember(member)}
                    className={`grid w-full grid-cols-[36px_1fr_auto] items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition hover:border-violet-500/40 sm:grid-cols-[40px_1fr_48px_auto] sm:px-4 ${
                      member.userId === currentUserId
                        ? "border-violet-500/40 bg-improve-muted/30"
                        : "border-white/[0.08] bg-canvas"
                    }`}
                  >
                    <RankBadge rank={idx + 1} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-white">
                          {member.name} {member.userId === currentUserId ? "(You)" : ""}
                        </span>
                        <AthleteRankBadge
                          level={memberLevel}
                          showLevel={false}
                          className="hidden sm:inline-flex"
                        />
                      </div>
                      <div className="truncate text-xs text-slate-400">
                        {member.calibratingWorkoutsCount} baseline workouts • Normalized rate
                      </div>
                    </div>
                    <div className="hidden justify-end sm:flex">
                      {renderRankDelta(member.rankDelta)}
                    </div>
                    <div className="flex justify-end">
                      <ImprovementCaseBadge
                        improvementPct={member.improvement30dPct}
                        calibratingWorkoutsCount={member.calibratingWorkoutsCount}
                      />
                    </div>
                  </button>
                );
              })}

              {/* Calibrating Rows Include Matching RankBadge So Names Align Vertically */}
              {improvementRows.calibrating.map((member) => (
                <div
                  key={member.userId}
                  className="grid w-full grid-cols-[36px_1fr_auto] items-center gap-3 rounded-xl border border-dashed border-white/15 bg-canvas/60 px-3.5 py-3 sm:grid-cols-[40px_1fr_48px_auto] sm:px-4"
                >
                  <RankBadge rank={null} isCalibrating />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-300">
                      {member.name}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      Calibrating baseline: {member.calibratingWorkoutsCount}/6 qualifying workouts
                    </div>
                  </div>
                  <div className="hidden sm:block" />
                  <div className="flex justify-end">
                    <ImprovementCaseBadge
                      improvementPct={null}
                      calibratingWorkoutsCount={member.calibratingWorkoutsCount}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="mb-1 text-sm font-bold text-white">
              Rolling 30-Day Performance vs Historical Baseline
            </h3>
            <p className="mb-4 text-xs text-slate-400">
              Normalized Weekly XP trajectory showing sustainable personal progression
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={IMPROVEMENT_TREND_DATA}
                  margin={{ top: 6, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1A2333" />
                  <XAxis dataKey="week" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} width={34} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0F1522",
                      borderColor: "rgba(255,255,255,0.1)",
                      borderRadius: "12px",
                      fontSize: "12px"
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="baseline"
                    name="30d Baseline XP"
                    stroke="#64748B"
                    fill="rgba(100,116,139,0.15)"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="current"
                    name="Current Rolling XP"
                    stroke="#8B5CF6"
                    fill="rgba(139,92,246,0.28)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      ) : null}

      {/* 3. OVERALL ACHIEVEMENT (XP) LEADERBOARD */}
      {boardType === "ACHIEVEMENT" ? (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">
                Overall Achievement (XP) Leaderboard
              </h2>
              <p className="text-xs text-slate-400">
                Daily workouts capped at {scoringRules.dailyXpCap} XP/day so extreme volume never drowns out consistency.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["DAILY", "WEEKLY", "MONTHLY", "ALL_TIME"] as const).map((p) => (
                <Button
                  key={p}
                  size="sm"
                  variant={period === p ? "secondary" : "outline"}
                  onClick={() => setPeriod(p)}
                >
                  {p.replace("_", " ")}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {achievementRows.map((member, idx) => {
              const xpVal =
                period === "DAILY"
                  ? Math.min(
                      Math.round(member.weeklyXp / Math.max(member.activeDaysThisWeek, 1)),
                      100
                    )
                  : period === "MONTHLY"
                    ? member.monthlyXp
                    : period === "ALL_TIME"
                      ? member.allTimeXp
                      : member.weeklyXp;
              const memberLevel =
                member.level ?? computeLevelProgress(member.allTimeXp, scoringRules).level;

              return (
                <button
                  key={member.userId}
                  type="button"
                  onClick={() => setInspectedMember(member)}
                  className={`grid w-full grid-cols-[36px_1fr_auto] items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition hover:border-orange-500/40 sm:grid-cols-[40px_1fr_48px_auto] sm:px-4 ${
                    member.userId === currentUserId
                      ? "border-orange-500/40 bg-xp-muted/30"
                      : "border-white/[0.08] bg-canvas"
                  }`}
                >
                  <RankBadge rank={idx + 1} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-white">
                        {member.name} {member.userId === currentUserId ? "(You)" : ""}
                      </span>
                      <AthleteRankBadge level={memberLevel} className="hidden sm:inline-flex" />
                    </div>
                    <div className="truncate text-xs text-slate-400">
                      {member.activeDaysThisWeek} active days this week
                    </div>
                  </div>
                  <div className="hidden justify-end sm:flex">
                    {renderRankDelta(member.rankDelta)}
                  </div>
                  <div className="flex justify-end">
                    <Badge tone="xp">{xpVal} XP</Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      ) : null}

      {/* 4. ACTIVITY-SPECIFIC LEADERBOARD */}
      {boardType === "ACTIVITY_SPECIFIC" ? (
        <Card>
          <div className="mb-4">
            <h2 className="text-base font-bold text-white">Activity-Specific Leaderboards</h2>
            <p className="text-xs text-slate-400">
              Compares only directly comparable sport metrics (
              {ACTIVITY_CATEGORY_META[selectedSport].comparableLeaderboardUnit.replace("_", " ")}).
            </p>
            <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-10">
              {SPORT_CATEGORIES.map((cat) => (
                <Button
                  key={cat}
                  size="sm"
                  variant={selectedSport === cat ? "primary" : "outline"}
                  onClick={() => setSelectedSport(cat)}
                  className="w-full"
                >
                  {ACTIVITY_CATEGORY_META[cat].shortLabel}
                </Button>
              ))}
            </div>
          </div>

          {sportRows.length === 0 ? (
            <EmptyState
              title={`No ${ACTIVITY_CATEGORY_META[selectedSport].shortLabel} logs in ${activeSquad.name} this week`}
              description="Be the first in your squad to put a score on this category board!"
            />
          ) : (
            <div className="space-y-2">
              {sportRows.map(({ member, value }, idx) => {
                const memberLevel =
                  member.level ?? computeLevelProgress(member.allTimeXp, scoringRules).level;
                return (
                  <div
                    key={member.userId}
                    className="grid grid-cols-[36px_1fr_auto] items-center gap-3 rounded-xl border border-white/[0.08] bg-canvas px-4 py-3"
                  >
                    <RankBadge rank={idx + 1} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-white">
                          {member.name} {member.userId === currentUserId ? "(You)" : ""}
                        </span>
                        <AthleteRankBadge
                          level={memberLevel}
                          showLevel={false}
                          className="hidden sm:inline-flex"
                        />
                      </div>
                      <div className="truncate text-xs text-slate-400">@{member.username}</div>
                    </div>
                    <Badge tone="consistency">
                      {value}{" "}
                      {ACTIVITY_CATEGORY_META[selectedSport].comparableLeaderboardUnit.replace(
                        "_",
                        " "
                      )}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : null}

      {/* Member Score Breakdown Modal */}
      {inspectedMember ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-breakdown-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectedMember(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-canvas-elevated p-5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-3">
                <GameRankCrest
                  level={
                    inspectedMember.level ??
                    computeLevelProgress(inspectedMember.allTimeXp, scoringRules).level
                  }
                  size="sm"
                  animated
                />
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-consistency-bright">
                    <Info className="h-3.5 w-3.5" />
                    <span>Player Rank Card</span>
                  </div>
                  <h3 id="member-breakdown-modal-title" className="text-base font-bold text-white">
                    {inspectedMember.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close score breakdown"
                onClick={() => setInspectedMember(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <AthleteRankBadge
                level={
                  inspectedMember.level ??
                  computeLevelProgress(inspectedMember.allTimeXp, scoringRules).level
                }
                fullTitle
              />
              <RoleCaseBadge role={inspectedMember.role} scope="SQUAD" />
              <ConsistencyCaseBadge
                activeDays={inspectedMember.activeDaysThisWeek}
                targetDays={inspectedMember.weeklyTargetDays}
                streakWeeks={inspectedMember.targetStreakWeeks}
              />
              <ImprovementCaseBadge
                improvementPct={inspectedMember.improvement30dPct}
                calibratingWorkoutsCount={inspectedMember.calibratingWorkoutsCount}
              />
            </div>

            <div className="mt-3.5 space-y-2.5 text-xs">
              <div className="flex justify-between rounded-xl border border-white/[0.08] bg-canvas p-3">
                <span className="text-slate-400">Consistency Target Completion</span>
                <strong className="text-consistency-bright tabular-nums">
                  {inspectedMember.activeDaysThisWeek}/{inspectedMember.weeklyTargetDays} Days (
                  {Math.min(
                    Math.round(
                      (inspectedMember.activeDaysThisWeek / inspectedMember.weeklyTargetDays) * 100
                    ),
                    100
                  )}
                  %)
                </strong>
              </div>
              <div className="flex justify-between rounded-xl border border-white/[0.08] bg-canvas p-3">
                <span className="text-slate-400">Multi-Week Target Streak</span>
                <strong className="text-white tabular-nums">
                  {inspectedMember.targetStreakWeeks} consecutive weeks
                </strong>
              </div>
              <div className="flex justify-between rounded-xl border border-white/[0.08] bg-canvas p-3">
                <span className="text-slate-400">30-Day Self-Improvement</span>
                <strong className="text-improve-bright tabular-nums">
                  {inspectedMember.improvement30dPct !== null
                    ? `+${inspectedMember.improvement30dPct}%`
                    : "Calibrating (<6 workouts)"}
                </strong>
              </div>
              <div className="flex justify-between rounded-xl border border-white/[0.08] bg-canvas p-3">
                <span className="text-slate-400">Weekly / Monthly / Lifetime XP</span>
                <strong className="text-xp-bright tabular-nums">
                  {inspectedMember.weeklyXp} / {inspectedMember.monthlyXp} /{" "}
                  {inspectedMember.allTimeXp} XP
                </strong>
              </div>
            </div>

            <Button
              variant="primary"
              onClick={() => setInspectedMember(null)}
              className="mt-4 w-full"
            >
              <Trophy className="h-4 w-4" />
              <span>Close Breakdown</span>
            </Button>
          </div>
        </div>
      ) : null}

      <ShareCardModal isOpen={shareOpen} onClose={() => setShareOpen(false)} />
    </ResponsiveAppShell>
  );
}
