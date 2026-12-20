"use client";

import React, { useMemo, useState } from "react";
import {
  ATHLETE_RANK_LADDER,
  BADGE_CASE_CATEGORIES,
  BADGE_CASE_CATEGORY_LABELS,
  BADGE_RANK_TIERS,
  type BadgeCaseCategory,
  type BadgeRankTier
} from "@fitduel/shared";
import { Award, Crown, Download, Lock, Scale, Settings, Sparkles } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { ResponsiveAppShell } from "@/components/layout/ResponsiveAppShell";
import {
  AchievementBadgeCard,
  AthleteRankBadge,
  Badge,
  Button,
  Card,
  ConsistencyCaseBadge,
  GameRankCrest,
  Input,
  LevelUpShowcaseCard,
  Select,
  SuccessBanner
} from "@/components/ui/primitives";
import { usePreviewStore } from "@/context/PreviewStoreContext";

const WEEKLY_XP_HISTORY = [
  { week: "Nov W1", xp: 95, activeDays: 3 },
  { week: "Nov W2", xp: 118, activeDays: 4 },
  { week: "Nov W3", xp: 132, activeDays: 5 },
  { week: "Nov W4", xp: 140, activeDays: 5 },
  { week: "Dec W1", xp: 148, activeDays: 5 },
  { week: "This Wk", xp: 152, activeDays: 4 }
];

export default function ProfileAndAnalyticsPage() {
  const {
    userProfile,
    squads,
    activities,
    currentUserId,
    computedSummary,
    athleteRank,
    badges,
    measurements,
    addMeasurement,
    updatePrivacyAndIntegrations,
    exportUserData
  } = usePreviewStore();

  const [weightInput, setWeightInput] = useState("74.9");
  const [waistInput, setWaistInput] = useState("82.6");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [rankFilter, setRankFilter] = useState<"ALL" | BadgeRankTier>("ALL");
  const [caseFilter, setCaseFilter] = useState<"ALL" | BadgeCaseCategory>("ALL");

  const myWorkouts = activities.filter((a) => a.userId === currentUserId);
  const unlockedCount = useMemo(() => badges.filter((b) => b.unlocked).length, [badges]);
  const filteredBadges = useMemo(
    () =>
      badges.filter((b) => {
        if (rankFilter !== "ALL" && b.rankTier !== rankFilter) return false;
        if (caseFilter !== "ALL" && b.caseCategory !== caseFilter) return false;
        return true;
      }),
    [badges, rankFilter, caseFilter]
  );

  async function handleSaveMeasurement(e: React.FormEvent) {
    e.preventDefault();
    const w = Number(weightInput);
    if (!w || w < 25) return;
    await addMeasurement(w, Number(waistInput) || undefined, "Private self-tracking entry");
    setFeedback("Saved private body measurement (strictly hidden from public & squad profiles).");
  }

  async function handleExportData() {
    const payload = await exportUserData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fitduel-export-${userProfile.username}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback("Downloaded self-service GDPR / Privacy JSON archive from live API.");
  }

  return (
    <ResponsiveAppShell>
      {/* Profile Identity Header — shrink-0 Square Avatar Never Distorts on Mobile */}
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4 sm:items-center">
          <div className="flex h-14 w-14 shrink-0 aspect-square items-center justify-center rounded-2xl bg-consistency-muted text-lg font-black text-consistency-bright ring-1 ring-emerald-500/40 sm:h-16 sm:w-16 sm:text-xl">
            {userProfile.avatarInitials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-white sm:text-2xl">{userProfile.fullName}</h1>
              <AthleteRankBadge level={computedSummary.levelInfo.level} fullTitle />
              <ConsistencyCaseBadge
                activeDays={computedSummary.activeDaysThisWeek}
                targetDays={userProfile.weeklyTargetDays}
                streakWeeks={computedSummary.targetStreakWeeks ?? 5}
              />
              <Badge tone="neutral">{userProfile.profileVisibility.replace("_", " ")}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              @{userProfile.username} • {userProfile.city}, {userProfile.country} (
              {userProfile.timezone})
            </p>
            <p className="mt-1 text-xs text-slate-300">{userProfile.bio}</p>
          </div>
        </div>

        <Button
          variant="outline"
          size="md"
          onClick={() => void handleExportData()}
          className="w-full shrink-0 sm:w-auto"
        >
          <Download className="h-4 w-4" />
          <span>Export My Data (JSON)</span>
        </Button>
      </header>

      {feedback ? (
        <div className="mb-5">
          <SuccessBanner message={feedback} />
        </div>
      ) : null}

      <div className="space-y-5">
          {/* Game-Style Level-Up Showcase Banner */}
          <LevelUpShowcaseCard
            level={computedSummary.levelInfo.level}
            lifetimeXp={computedSummary.lifetimeXp}
            xpIntoLevel={computedSummary.levelInfo.xpIntoLevel}
            xpNeededForNextLevel={computedSummary.levelInfo.xpNeededForNextLevel}
            progressPct={computedSummary.levelInfo.progressPct}
            currentRankTitle={athleteRank.current.title}
            nextRankTitle={athleteRank.next?.title ?? null}
            nextRankMinLevel={athleteRank.next?.minLevel ?? null}
          />

          {/* Lifetime Stats Strip */}
          <Card>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-white/[0.08] bg-canvas p-3.5">
                <div className="text-xs text-slate-400">Lifetime XP</div>
                <div className="mt-1 text-xl font-extrabold text-xp-bright tabular-nums">
                  {computedSummary.lifetimeXp} XP
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-canvas p-3.5">
                <div className="text-xs text-slate-400">30d Self-Growth</div>
                <div className="mt-1 text-xl font-extrabold text-improve-bright tabular-nums">
                  +{computedSummary.improvement30dPct}%
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-canvas p-3.5">
                <div className="text-xs text-slate-400">Logged Workouts</div>
                <div className="mt-1 text-xl font-extrabold text-white tabular-nums">
                  {myWorkouts.length + 17}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-canvas p-3.5">
                <div className="text-xs text-slate-400">Active Squads</div>
                <div className="mt-1 text-xl font-extrabold text-consistency-bright tabular-nums">
                  {squads.length}
                </div>
              </div>
            </div>
          </Card>

          {/* Visual Analytics Chart — Instant Render & Flush Left Y-Axis */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">Weekly XP &amp; Consistency Growth</h2>
                <p className="text-xs text-slate-400">
                  Self-referenced personal analytics (non-medical fitness tracking)
                </p>
              </div>
              <Sparkles className="h-4 w-4 text-xp-bright" />
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={WEEKLY_XP_HISTORY}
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
                  <Bar
                    dataKey="xp"
                    name="Weekly XP"
                    fill="#10B981"
                    radius={[8, 8, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Athlete League Rank Ladder (Rookie -> Diamond) */}
          <Card>
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-300" />
                <div>
                  <h2 className="text-base font-bold text-white">Athlete League Rank Ladder</h2>
                  <p className="text-xs text-slate-400">
                    Current League: <strong className="text-white">{athleteRank.current.title}</strong>
                    {athleteRank.next
                      ? ` • ${athleteRank.levelsToNextRank} level${athleteRank.levelsToNextRank === 1 ? "" : "s"} to ${athleteRank.next.title}`
                      : " • Highest League Achieved"}
                  </p>
                </div>
              </div>
              <AthleteRankBadge level={computedSummary.levelInfo.level} fullTitle />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {ATHLETE_RANK_LADDER.map((rankStep) => {
                const isCurrent = rankStep.tier === athleteRank.current.tier;
                const isReached = computedSummary.levelInfo.level >= rankStep.minLevel;
                return (
                  <div
                    key={rankStep.tier}
                    className={`flex flex-col items-center justify-between rounded-2xl border p-3.5 text-center transition ${
                      isCurrent
                        ? "fd-badge-shimmer relative overflow-hidden border-amber-400/55 bg-gradient-to-b from-amber-950/35 to-canvas shadow-[0_0_20px_rgba(245,158,11,0.14)]"
                        : isReached
                          ? "border-emerald-500/35 bg-canvas text-white"
                          : "border-dashed border-white/15 bg-canvas/45 text-slate-400"
                    }`}
                  >
                    <GameRankCrest
                      level={isCurrent ? computedSummary.levelInfo.level : rankStep.minLevel}
                      tierOverride={rankStep.tier}
                      size="md"
                      locked={!isReached}
                      animated={isCurrent}
                      showLevel={isReached}
                    />
                    <div className="mt-2">
                      {isCurrent ? (
                        <span className="mb-1 inline-block rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-amber-300">
                          Current Rank
                        </span>
                      ) : null}
                      <div className="text-xs font-black text-white">{rankStep.title}</div>
                      <p className="mt-0.5 text-[10px] leading-snug text-slate-400">
                        {rankStep.tagline}
                      </p>
                    </div>
                    <div className="mt-2 w-full border-t border-white/[0.06] pt-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 tabular-nums">
                      {rankStep.maxLevel
                        ? `LVL ${rankStep.minLevel}–${rankStep.maxLevel}`
                        : `LVL ${rankStep.minLevel}+`}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Achievements & Multi-Tier Case Badges */}
          <Card>
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-xp-bright" />
                  <h2 className="text-base font-bold text-white">
                    Rank &amp; Case Badges Vault
                  </h2>
                  <Badge tone="consistency">
                    {unlockedCount} / {badges.length} Unlocked
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  Badges awarded dynamically across Bronze–Diamond ranks and 6 fair-play fitness cases.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  controlSize="sm"
                  aria-label="Filter badges by rank tier"
                  value={rankFilter}
                  onChange={(e) => setRankFilter(e.target.value as "ALL" | BadgeRankTier)}
                >
                  <option value="ALL">All Ranks ({badges.length})</option>
                  {BADGE_RANK_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {tier} Rank
                    </option>
                  ))}
                </Select>

                <Select
                  controlSize="sm"
                  aria-label="Filter badges by case category"
                  value={caseFilter}
                  onChange={(e) => setCaseFilter(e.target.value as "ALL" | BadgeCaseCategory)}
                >
                  <option value="ALL">All Cases</option>
                  {BADGE_CASE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {BADGE_CASE_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredBadges.map((b) => (
                <AchievementBadgeCard key={b.code} badge={b} />
              ))}
            </div>
          </Card>

          {/* Equal-Height 6 / 6 Bento Split: Private Measurements + Weekly Target & Privacy */}
          <div className="grid items-stretch gap-4 lg:grid-cols-12">
            <Card className="flex h-full flex-col justify-between lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Scale className="h-4 w-4 text-improve-bright" />
                    <h2 className="text-base font-bold text-white">Private Body Measurements</h2>
                  </div>
                  <Badge tone="improve">
                    <Lock className="h-3 w-3" />
                    <span>Strictly Private</span>
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Never exposed on public profiles, squad feeds, or share cards by default.
                </p>

                <div className="mt-3.5 space-y-2">
                  {measurements.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-canvas px-3.5 py-2.5 text-xs"
                    >
                      <span className="text-slate-400 tabular-nums">{m.recordedDate}</span>
                      <strong className="text-white tabular-nums">
                        {m.weightKg} kg {m.waistCm ? `• ${m.waistCm} cm waist` : ""}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Clean Uniform 40px Grid Form — Never Misaligns on Mobile */}
              <form
                onSubmit={(e) => void handleSaveMeasurement(e)}
                className="mt-4 grid grid-cols-2 gap-2 pt-2 sm:grid-cols-[1fr_1fr_auto]"
              >
                <Input
                  type="number"
                  step={0.1}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="Weight (kg)"
                  className="tabular-nums"
                />
                <Input
                  type="number"
                  step={0.1}
                  value={waistInput}
                  onChange={(e) => setWaistInput(e.target.value)}
                  placeholder="Waist (cm)"
                  className="tabular-nums"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="col-span-2 w-full sm:col-span-1 sm:w-auto"
                >
                  Log Entry
                </Button>
              </form>
            </Card>

            <Card className="flex h-full flex-col justify-between space-y-3 lg:col-span-6">
              <div>
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-consistency-bright" />
                  <h2 className="text-base font-bold text-white">
                    Weekly Target &amp; Privacy Controls
                  </h2>
                </div>

                <div className="mt-3.5 rounded-xl border border-white/[0.08] bg-canvas p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300">
                      Current Target:{" "}
                      <strong className="text-white">
                        {userProfile.weeklyTargetDays} Active Days/wk
                      </strong>
                    </span>{" "}
                    {userProfile.scheduledNextWeekTargetDays ? (
                      <Badge tone="consistency">
                        Next Mon: {userProfile.scheduledNextWeekTargetDays}d
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                    Target edits apply next Monday 00:00 so nobody can lower goals Sunday night to inflate Consistency %.
                  </p>
                  {/* Clean 5-Column Single-Row Selector — Zero 3+2 Wrap */}
                  <div className="mt-3 grid grid-cols-5 gap-1.5">
                    {[2, 3, 4, 5, 6].map((d) => {
                      const selected =
                        (userProfile.scheduledNextWeekTargetDays ??
                          userProfile.weeklyTargetDays) === d;
                      return (
                        <Button
                          key={d}
                          type="button"
                          size="sm"
                          variant={selected ? "primary" : "outline"}
                          onClick={() => {
                            void updatePrivacyAndIntegrations({ scheduleWeeklyTarget: d });
                            setFeedback(
                              `Scheduled ${d} active days/week target starting next Monday.`
                            );
                          }}
                          className="w-full px-0"
                        >
                          {d}d
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex h-11 items-center justify-between rounded-xl border border-white/[0.08] bg-canvas px-3.5 text-xs">
                  <span>Hide exact GPS start/end workout location</span>
                  <input
                    type="checkbox"
                    checked={userProfile.hideExactLocation}
                    onChange={(e) =>
                      void updatePrivacyAndIntegrations({ hideExactLocation: e.target.checked })
                    }
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>

                <label className="flex h-11 items-center justify-between rounded-xl border border-white/[0.08] bg-canvas px-3.5 text-xs">
                  <span>Keep body weight &amp; measurements private</span>
                  <input
                    type="checkbox"
                    checked={userProfile.hideBodyMeasurements}
                    onChange={(e) =>
                      void updatePrivacyAndIntegrations({ hideBodyMeasurements: e.target.checked })
                    }
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>
              </div>
            </Card>
          </div>
        </div>
    </ResponsiveAppShell>
  );
}
