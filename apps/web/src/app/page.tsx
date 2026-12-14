"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ACTIVITY_CATEGORY_META, DEFAULT_SCORING_RULES_V1 } from "@fitduel/shared";
import {
  Award,
  Bell,
  ChevronRight,
  Clock,
  Flame,
  Play,
  Plus,
  Share2,
  TrendingUp,
  Trophy,
  UserPlus,
  X
} from "lucide-react";
import { ResponsiveAppShell } from "@/components/layout/ResponsiveAppShell";
import {
  Badge,
  Button,
  Card,
  ConsistencyRing,
  EmptyState,
  ErrorState,
  Skeleton
} from "@/components/ui/primitives";
import { ActivityDetailModal } from "@/components/activities/ActivityDetailModal";
import { ShareCardModal } from "@/components/share/ShareCardModal";
import { type PreviewActivity, usePreviewStore } from "@/context/PreviewStoreContext";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function HomeDashboardPage() {
  const router = useRouter();
  const {
    currentUserId,
    userProfile,
    activeSquad,
    activities,
    notifications,
    markAllNotificationsRead,
    computedSummary,
    screenState,
    setScreenState,
    logActivity
  } = usePreviewStore();

  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareTitle, setShareTitle] = useState<string | undefined>(undefined);
  const [liveTimerOpen, setLiveTimerOpen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const myMemberRow = activeSquad.members.find((m) => m.userId === currentUserId);
  const weekDays = myMemberRow?.weekDaysCompleted ?? [true, false, true, true, true, false, false];

  const topThreeConsistency = [...activeSquad.members]
    .sort((a, b) => {
      const scoreA = Math.min(a.activeDaysThisWeek / a.weeklyTargetDays, 1);
      const scoreB = Math.min(b.activeDaysThisWeek / b.weeklyTargetDays, 1);
      return scoreB - scoreA || b.targetStreakWeeks - a.targetStreakWeeks;
    })
    .slice(0, 3);

  const myRecentActivities = activities.filter((a) => a.userId === currentUserId);
  const selectedActivity: PreviewActivity | null =
    activities.find((a) => a.id === selectedActivityId) ?? null;

  function handleCompleteQuickTimer() {
    setTimerRunning(false);
    const effectiveSeconds = Math.max(elapsedSeconds, 1500);
    logActivity({
      category: "YOGA_MOBILITY",
      title: "Live Tracked Mobility & Recovery Session",
      description: "Completed via Dashboard Live Activity Timer.",
      localDate: "2026-12-15",
      startTimeLabel: "Now",
      durationSeconds: effectiveSeconds,
      verificationStatus: "MANUAL_ATTESTED",
      sourceLabel: "Manual Log"
    });
    setElapsedSeconds(0);
    setLiveTimerOpen(false);
  }

  return (
    <ResponsiveAppShell>
      {/* A. Welcome Header — Strict 40px Control Alignment */}
      <header className="mb-6 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-consistency-muted text-base font-bold text-consistency-bright ring-1 ring-emerald-500/30">
            {userProfile.avatarInitials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-400">
              Squad: <strong className="text-consistency-bright">{activeSquad.name}</strong>
            </p>
            <h1 className="truncate text-lg font-bold tracking-tight text-white sm:text-2xl">
              Hey, {userProfile.fullName.split(" ")[0]}{" "}
              <span className="hidden font-medium text-slate-400 sm:inline">
                (@{userProfile.username})
              </span>
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            size="md"
            onClick={() => {
              setShareTitle(undefined);
              setShareOpen(true);
            }}
          >
            <Share2 className="h-4 w-4" />
            <span className="hidden sm:inline">Share Card</span>
            <span className="sm:hidden">Share</span>
          </Button>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Open notifications"
            className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-canvas-elevated text-slate-200 transition hover:border-white/20 hover:bg-canvas-subtle"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-xp px-1 text-[10px] font-bold leading-none text-slate-950">
                {unreadCount}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      {/* Notification Popover Drawer */}
      {notifOpen ? (
        <Card className="mb-6 border-emerald-500/30">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
            <h2 className="text-sm font-bold text-white">Notifications ({notifications.length})</h2>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={markAllNotificationsRead}>
                Mark all read
              </Button>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {notifications.map((n) => (
              <Link
                key={n.id}
                href={n.actionHref}
                onClick={() => setNotifOpen(false)}
                className={`block rounded-xl border px-3.5 py-2.5 text-xs transition ${
                  n.read
                    ? "border-white/[0.08] bg-canvas text-slate-400"
                    : "border-emerald-500/30 bg-consistency-muted/40 text-slate-100"
                }`}
              >
                <div className="flex justify-between gap-2 font-semibold">
                  <span>{n.title}</span>
                  <span className="shrink-0 text-[11px] text-slate-400">{n.timeLabel}</span>
                </div>
                <p className="mt-0.5 text-slate-300">{n.body}</p>
              </Link>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Screen UI States */}
      {screenState === "skeleton" ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <div className="grid gap-4 lg:grid-cols-12">
            <Skeleton className="h-56 lg:col-span-7" />
            <Skeleton className="h-56 lg:col-span-5" />
          </div>
          <Skeleton className="h-48 w-full" />
        </div>
      ) : null}

      {screenState === "error" ? (
        <ErrorState
          title="Could not sync dashboard snapshot"
          message="Temporary network failure fetching your weekly summary."
          onRetry={() => setScreenState("ready")}
        />
      ) : null}

      {screenState === "empty" ? (
        <EmptyState
          title="Welcome to Week 1 of your fitness journey!"
          description="Log a walk, gym session, yoga flow, or home workout to start your personal consistency ring."
          actionLabel="Log Your First Workout"
          onAction={() => {
            setScreenState("ready");
            router.push("/add-activity");
          }}
        />
      ) : null}

      {screenState === "ready" ? (
        <div className="space-y-5">
          {/* H. Quick Actions — Hero full-width top CTA on mobile + 2x2 grid; 5-col single row on lg */}
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
            <Button
              variant="primary"
              onClick={() => router.push("/add-activity")}
              className="col-span-2 w-full lg:col-span-1"
            >
              <Plus className="h-4 w-4" />
              <span>Log Workout</span>
            </Button>
            <Button variant="secondary" onClick={() => setLiveTimerOpen(true)} className="w-full">
              <Play className="h-4 w-4" />
              <span>Start Timer</span>
            </Button>
            <Button variant="outline" onClick={() => router.push("/squad")} className="w-full">
              <Flame className="h-4 w-4 text-xp-bright" />
              <span>Challenges</span>
            </Button>
            <Button variant="outline" onClick={() => router.push("/squad")} className="w-full">
              <UserPlus className="h-4 w-4 text-consistency-bright" />
              <span>Invite Squad</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/leaderboards")}
              className="w-full"
            >
              <Trophy className="h-4 w-4 text-improve-bright" />
              <span>Leaderboards</span>
            </Button>
          </div>

          {/* ROW 1 (7 / 5 Bento Split): Weekly Consistency + Weekly Activity Summary */}
          <div className="grid items-stretch gap-4 lg:grid-cols-12">
            <Card className="flex h-full flex-col justify-between lg:col-span-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <ConsistencyRing
                  activeDays={computedSummary.activeDaysThisWeek}
                  targetDays={userProfile.weeklyTargetDays}
                  size={108}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="consistency">
                      {Math.min(
                        Math.round(
                          (computedSummary.activeDaysThisWeek / userProfile.weeklyTargetDays) * 100
                        ),
                        100
                      )}
                      % Weekly Goal
                    </Badge>
                    {computedSummary.weeklyBonusXp > 0 ? (
                      <Badge tone="xp">+{computedSummary.weeklyBonusXp} XP Bonus</Badge>
                    ) : null}
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-white">Weekly Consistency</h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    Rest days are built in. Complete {userProfile.weeklyTargetDays} active days (≥10
                    XP/day) from Monday to Sunday for a 100% score.
                  </p>
                </div>
              </div>

              {/* Mon–Sun Weekly Calendar */}
              <div className="mt-5 grid grid-cols-7 gap-1.5 border-t border-white/[0.08] pt-4">
                {WEEKDAY_LABELS.map((day, idx) => {
                  const done = weekDays[idx];
                  return (
                    <div
                      key={day}
                      className={`flex h-14 flex-col items-center justify-center rounded-xl border text-xs transition ${
                        done
                          ? "border-emerald-500/40 bg-consistency-muted text-consistency-bright"
                          : "border-white/[0.08] bg-canvas text-slate-400"
                      }`}
                    >
                      <span className="text-[11px] font-medium leading-none">{day}</span>
                      <span className="mt-1.5 text-sm font-bold leading-none">
                        {done ? "✓" : "·"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* B. Weekly Activity Summary — Stretched Equal-Height 2x2 Grid */}
            <Card className="flex h-full flex-col justify-between lg:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Weekly Activity Summary
                </h2>
                <Badge tone="neutral">Mon–Sun</Badge>
              </div>
              <div className="grid flex-1 grid-cols-2 gap-3">
                <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-canvas p-3.5">
                  <div className="text-xs text-slate-400">Active Days</div>
                  <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">
                    {computedSummary.activeDaysThisWeek} / {userProfile.weeklyTargetDays}
                  </div>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-canvas p-3.5">
                  <div className="text-xs text-slate-400">Weekly XP</div>
                  <div className="mt-2 text-2xl font-extrabold text-xp-bright tabular-nums">
                    {computedSummary.weeklyXp} XP
                  </div>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-canvas p-3.5">
                  <div className="text-xs text-slate-400">Active Minutes</div>
                  <div className="mt-2 text-2xl font-extrabold text-white tabular-nums">
                    {computedSummary.totalDurationMinutesThisWeek}m
                  </div>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-canvas p-3.5">
                  <div className="text-xs text-slate-400">Workouts Done</div>
                  <div className="mt-2 text-2xl font-extrabold text-consistency-bright tabular-nums">
                    {computedSummary.activitiesThisWeekCount}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* ROW 2 (Exact Same 7 / 5 Bento Split): XP Progression + 30-Day Improvement */}
          <div className="grid items-stretch gap-4 lg:grid-cols-12">
            <Card className="flex h-full flex-col justify-between lg:col-span-7">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    XP &amp; Level Progression
                  </h2>
                  <Badge tone="xp">Level {computedSummary.levelInfo.level}</Badge>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-white/[0.08] bg-canvas p-3">
                    <div className="text-[11px] text-slate-400">Today XP</div>
                    <div className="mt-1 text-lg font-bold text-white tabular-nums">
                      {computedSummary.todayXp} / {DEFAULT_SCORING_RULES_V1.dailyXpCap}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.08] bg-canvas p-3">
                    <div className="text-[11px] text-slate-400">Weekly XP</div>
                    <div className="mt-1 text-lg font-bold text-xp-bright tabular-nums">
                      {computedSummary.weeklyXp}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.08] bg-canvas p-3">
                    <div className="text-[11px] text-slate-400">Monthly XP</div>
                    <div className="mt-1 text-lg font-bold text-white tabular-nums">
                      {computedSummary.monthlyXp}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-2">
                <div className="flex justify-between text-xs text-slate-400 tabular-nums">
                  <span>Lifetime: {computedSummary.lifetimeXp} XP</span>
                  <span>
                    {computedSummary.levelInfo.xpNeededForNextLevel} XP to Level{" "}
                    {computedSummary.levelInfo.level + 1}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full rounded-full bg-xp transition-all duration-500"
                    style={{ width: `${computedSummary.levelInfo.progressPct}%` }}
                  />
                </div>
              </div>
            </Card>

            {/* E. Personal Improvement */}
            <Card className="flex h-full flex-col justify-between lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    30-Day Self-Improvement
                  </h2>
                  <TrendingUp className="h-4 w-4 text-improve-bright" />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <span className="text-3xl font-extrabold leading-none text-improve-bright tabular-nums">
                    +{computedSummary.improvement30dPct}%
                  </span>
                  <Badge tone="improve">vs Prior 30d</Badge>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                  Measured against your own calibrated 30-day baseline ({myRecentActivities.length + 17}{" "}
                  qualifying sessions). Competing against yesterday&apos;s you.
                </p>
              </div>
              <Link
                href="/leaderboards"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-improve-bright hover:underline"
              >
                <span>Open Personal Improvement Board</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </Card>
          </div>

          {/* ROW 3 (Exact Same 7 / 5 Bento Split!): Recent Activities (7) + Squad Podium (5) */}
          <div className="grid items-stretch gap-4 lg:grid-cols-12">
            {/* G. Recent Activities (lg:col-span-7 aligns vertically with Rows 1 & 2!) */}
            <Card className="flex h-full flex-col justify-between lg:col-span-7">
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-white">Recent Activities</h2>
                    <p className="text-xs text-slate-400">
                      Tap any workout to inspect metrics, sets, reactions, or recalculate XP
                    </p>
                  </div>
                  <Link
                    href="/add-activity"
                    className="inline-flex h-8 items-center rounded-lg bg-xp-muted px-3 text-xs font-semibold text-xp-bright hover:bg-xp/20"
                  >
                    + Log New
                  </Link>
                </div>

                <div className="mt-4 space-y-2.5">
                  {myRecentActivities.map((act) => {
                    const meta = ACTIVITY_CATEGORY_META[act.category];
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => setSelectedActivityId(act.id)}
                        className="grid w-full grid-cols-[1fr_auto] items-center gap-3 rounded-xl border border-white/[0.08] bg-canvas px-4 py-3 text-left transition hover:border-emerald-500/40"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Badge tone="neutral">{meta.shortLabel}</Badge>
                            <span className="truncate text-sm font-semibold text-white">
                              {act.title}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 tabular-nums">
                            <span>{act.localDate}</span>
                            <span>•</span>
                            <span>{Math.round(act.durationSeconds / 60)} min</span>
                            {act.distanceMeters ? (
                              <>
                                <span>•</span>
                                <span>
                                  {act.category === "SWIMMING"
                                    ? `${act.distanceMeters} m`
                                    : `${(act.distanceMeters / 1000).toFixed(2)} km`}
                                </span>
                              </>
                            ) : null}
                            {act.exercises ? (
                              <>
                                <span>•</span>
                                <span>{act.exercises.length} exercises</span>
                              </>
                            ) : null}
                            <span>•</span>
                            <span className="font-medium text-emerald-400">{act.sourceLabel}</span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge tone="xp">+{act.awardedXp} XP</Badge>
                          <ChevronRight className="h-4 w-4 text-slate-500" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>

            {/* F. Squad Leaderboard Preview (lg:col-span-5 aligns vertically with Rows 1 & 2!) */}
            <Card className="flex h-full flex-col justify-between lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-white">{activeSquad.name} Podium</h2>
                    <p className="text-xs text-slate-400">Top 3 Consistency Scores this week</p>
                  </div>
                  <Link
                    href="/leaderboards"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-consistency-bright hover:underline"
                  >
                    <span>Full Board</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-4 space-y-2.5">
                  {topThreeConsistency.map((member, index) => {
                    const pct = Math.min(
                      Math.round((member.activeDaysThisWeek / member.weeklyTargetDays) * 100),
                      100
                    );
                    const prevPct =
                      index > 0
                        ? Math.min(
                            Math.round(
                              (topThreeConsistency[index - 1]!.activeDaysThisWeek /
                                topThreeConsistency[index - 1]!.weeklyTargetDays) *
                                100
                            ),
                            100
                          )
                        : -1;
                    const displayRank = index > 0 && pct === prevPct ? 1 : index + 1;

                    return (
                      <div
                        key={member.userId}
                        className={`grid grid-cols-[32px_1fr_auto] items-center gap-3 rounded-xl border px-3.5 py-3 ${
                          member.userId === currentUserId
                            ? "border-emerald-500/40 bg-consistency-muted/30"
                            : "border-white/[0.08] bg-canvas"
                        }`}
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas-subtle text-xs font-bold text-consistency-bright tabular-nums">
                          #{displayRank}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-white">
                            {member.name} {member.userId === currentUserId ? "(You)" : ""}
                          </div>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            {member.activeDaysThisWeek}/{member.weeklyTargetDays} days •{" "}
                            {member.weeklyXp} XP
                          </div>
                        </div>
                        <Badge tone="consistency">{pct}%</Badge>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-white/[0.08] bg-canvas px-3.5 py-2.5 text-[11px] text-slate-400">
                4/4 and 5/5 personal targets both earn <strong className="text-white">100%</strong>{" "}
                and share Co-Rank #1 fairly.
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {/* Live Workout Timer Modal */}
      {liveTimerOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-canvas-elevated p-5 text-center">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-xp-bright">
                <Clock className="h-4 w-4" />
                <span>Live Workout Tracker</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setLiveTimerOpen(false);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="my-6 text-5xl font-black text-white tabular-nums">
              {String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:
              {String(elapsedSeconds % 60).padStart(2, "0")}
            </div>

            <div className="flex justify-center gap-2.5">
              <Button
                variant={timerRunning ? "outline" : "primary"}
                onClick={() => setTimerRunning((r) => !r)}
              >
                {timerRunning ? "Pause" : "Start Timer"}
              </Button>
              <Button variant="secondary" onClick={handleCompleteQuickTimer}>
                <Award className="h-4 w-4" />
                <span>Finish &amp; Log</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <ActivityDetailModal
        activity={selectedActivity}
        onClose={() => setSelectedActivityId(null)}
        onShare={(title) => {
          setSelectedActivityId(null);
          setShareTitle(title);
          setShareOpen(true);
        }}
      />

      <ShareCardModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        headlineActivityTitle={shareTitle}
      />
    </ResponsiveAppShell>
  );
}
