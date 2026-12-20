"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ACTIVITY_CATEGORIES, ACTIVITY_CATEGORY_META } from "@fitduel/shared";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  HeartHandshake,
  Lock,
  Share2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Users
} from "lucide-react";
import { Badge, Card, ConsistencyRing } from "@/components/ui/primitives";
import { usePreviewStore } from "@/context/PreviewStoreContext";

const FAQS = [
  {
    q: "How can a gym lifter, a walker, and a runner compete fairly in the same squad?",
    a: "Our default Consistency Leaderboard ranks members on completing their personal weekly active-day target (4/4 = 100% ties 5/5 = 100%), while our Personal Improvement Leaderboard compares everyone against their own 30-day historical baseline."
  },
  {
    q: "Do I lose everything if I take rest days or miss one day?",
    a: "Never. Rest and recovery are essential to fitness. You choose 2 to 6 weekly active days — rest days are built right into a 100% score with zero toxic streak shaming."
  },
  {
    q: "Do I need a smartwatch or paid Strava/Hevy subscription to join?",
    a: "No. Log workouts manually in 15 seconds, upload workout screenshots from any app (Apple Fitness, Google Fit, Cult.fit, Strong) via OCR, import CSVs, or optionally connect Strava, Lyfta, or Hevy."
  },
  {
    q: "Are my body weight and GPS home location kept private?",
    a: "Yes. Body measurements are strictly private by default, and exact workout start/end GPS coordinates are hidden automatically across feeds and share stickers."
  }
];

export default function PublicLandingWebsitePage() {
  const router = useRouter();
  const { isAuthenticated, demoLogin } = usePreviewStore();
  const [launchingDemo, setLaunchingDemo] = useState(false);

  async function handleOpenLiveApp() {
    if (isAuthenticated) {
      router.push("/");
      return;
    }
    setLaunchingDemo(true);
    try {
      await demoLogin();
      router.push("/");
    } finally {
      setLaunchingDemo(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-slate-100">
      {/* 72px Sticky Glass Header — Locked to Exact max-w-6xl Content Rail */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-consistency text-sm font-black text-slate-950">
              FD
            </span>
            <span className="text-lg font-bold tracking-tight text-white">FitDuel</span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-300 md:flex">
            <a href="#how-it-works" className="transition hover:text-white">
              How It Works
            </a>
            <a href="#logger" className="transition hover:text-white">
              Unified Logger
            </a>
            <a href="#leaderboards" className="transition hover:text-white">
              4 Leaderboards
            </a>
            <a href="#faq" className="transition hover:text-white">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link
                href="/"
                className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-consistency px-4 text-xs font-bold leading-none text-slate-950 shadow-[0_1px_0_rgba(255,255,255,0.25)_inset] transition hover:bg-consistency-bright"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-white/10 bg-canvas-elevated px-3.5 text-xs font-semibold text-slate-200 transition hover:border-white/20 hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-consistency px-4 text-xs font-bold leading-none text-slate-950 shadow-[0_1px_0_rgba(255,255,255,0.25)_inset] transition hover:bg-consistency-bright"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 1. HERO SECTION — Locked max-w-6xl Container & Matched 48px CTAs */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Badge tone="consistency">Showing Up Beats Showing Off</Badge>
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[54px]">
              Your Fitness Journey.{" "}
              <span className="text-consistency-bright">Your Friends.</span> Your Progress.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Track every workout, compete with friends, and build consistency across gym, running,
              walking, yoga, and sports.{" "}
              <strong className="font-semibold text-white">
                Strava is for performance. FitDuel is for consistency, community, and self-improvement.
              </strong>
            </p>

            {/* Matched h-12 (48px) Hero CTAs — Full-Width Stack on Mobile, Inline on sm+ */}
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href="/register"
                className="inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-consistency px-6 text-sm font-bold leading-none text-slate-950 shadow-[0_2px_0_rgba(255,255,255,0.25)_inset] transition hover:bg-consistency-bright sm:w-auto"
              >
                <span>Start Your Fitness Journey</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
              <button
                type="button"
                disabled={launchingDemo}
                onClick={() => void handleOpenLiveApp()}
                className="inline-flex h-12 w-full items-center justify-center whitespace-nowrap rounded-xl border border-emerald-500/35 bg-consistency-muted/25 px-5 text-sm font-semibold leading-none text-consistency-bright transition hover:bg-consistency-muted/40 disabled:opacity-50 sm:w-auto"
              >
                {launchingDemo ? "Signing In..." : isAuthenticated ? "Open My Dashboard" : "Try Live Demo"}
              </button>
              <a
                href="#how-it-works"
                className="inline-flex h-12 w-full items-center justify-center whitespace-nowrap rounded-xl border border-white/15 bg-canvas-elevated px-6 text-sm font-semibold leading-none text-white transition hover:border-white/25 hover:bg-canvas-subtle sm:w-auto"
              >
                See How It Works
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-6 text-xs">
              <div>
                <div className="text-lg font-extrabold text-white tabular-nums">11 Sports</div>
                <div className="text-slate-400">Unified XP Engine</div>
              </div>
              <div>
                <div className="text-lg font-extrabold text-consistency-bright tabular-nums">
                  4 Boards
                </div>
                <div className="text-slate-400">Fair for Beginners</div>
              </div>
              <div>
                <div className="text-lg font-extrabold text-improve-bright tabular-nums">
                  4–15 Friends
                </div>
                <div className="text-slate-400">Private Squads</div>
              </div>
            </div>
          </div>

          {/* Live Product Dashboard UI Mockup */}
          <Card className="border-emerald-500/30 bg-canvas-elevated/95 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Squad • Morning Movers
                </div>
                <div className="mt-0.5 text-sm font-bold text-white">
                  Weekly Consistency Standing
                </div>
              </div>
              <Badge tone="consistency">Mon–Sun Live</Badge>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <ConsistencyRing activeDays={4} targetDays={5} size={100} />
              <div className="min-w-0 space-y-1.5 text-xs">
                <div className="text-sm font-bold text-white tabular-nums">
                  4/5 Active Days • 152 XP
                </div>
                <div className="font-semibold text-improve-bright">
                  +18.4% vs prior 30d baseline
                </div>
                <div className="text-slate-400">Gym + 5.4K Run + Walk + Badminton</div>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-3.5 text-xs">
              <div className="grid grid-cols-[28px_1fr_auto] items-center gap-2 rounded-xl border border-white/[0.06] bg-canvas px-3 py-2.5">
                <span className="font-extrabold text-consistency-bright">#1</span>
                <span className="truncate text-slate-200">Priya K. (Yoga &amp; Walks • 4/4d)</span>
                <strong className="text-consistency-bright tabular-nums">100%</strong>
              </div>
              <div className="grid grid-cols-[28px_1fr_auto] items-center gap-2 rounded-xl border border-white/[0.06] bg-canvas px-3 py-2.5">
                <span className="font-extrabold text-consistency-bright">#1</span>
                <span className="truncate text-slate-200">Rohan M. (Run &amp; Cycle • 5/5d)</span>
                <strong className="text-consistency-bright tabular-nums">100%</strong>
              </div>
              <div className="grid grid-cols-[28px_1fr_auto] items-center gap-2 rounded-xl border border-emerald-500/30 bg-consistency-muted/25 px-3 py-2.5">
                <span className="font-extrabold text-consistency-bright">#3</span>
                <span className="truncate font-semibold text-white">
                  Aarav S. (Gym &amp; Sports • 4/5d)
                </span>
                <strong className="text-consistency-bright tabular-nums">80%</strong>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* 2. FULL-BLEED BORDERED 11-ACTIVITY STRIP (Duolingo Benchmark) */}
      <section className="border-y border-white/[0.08] bg-canvas-elevated/60 py-6">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Every Workout Counts — {ACTIVITY_CATEGORIES.length} Unified Categories
            </span>
            <span className="text-xs text-consistency-bright">
              Smooth distance scaling • Zero session-splitting exploits
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {ACTIVITY_CATEGORIES.map((cat) => (
              <div
                key={cat}
                className="flex h-10 items-center justify-between rounded-xl border border-white/[0.07] bg-canvas px-3 text-xs"
              >
                <span className="truncate font-semibold text-slate-200">
                  {ACTIVITY_CATEGORY_META[cat].shortLabel}
                </span>
                <span className="ml-2 shrink-0 text-[11px] text-slate-500">
                  {ACTIVITY_CATEGORY_META[cat].comparableLeaderboardUnit.replace("_", " ")}
                </span>
              </div>
            ))}
            <Link
              href="/add-activity"
              className="flex h-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-consistency-muted/25 px-3 text-xs font-bold text-consistency-bright transition hover:bg-consistency-muted/40"
            >
              Try Logger →
            </Link>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-24 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {/* 3. HOW IT WORKS — Equal-Height 3-Column Bento */}
        <section id="how-it-works" className="space-y-8">
          <div className="max-w-2xl">
            <Badge tone="xp">Better Together • Stronger Every Day</Badge>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Built for Sustainable Habits, Not Burnout
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Traditional fitness apps reward whoever has 12 free hours a week. FitDuel rewards showing up for the goal you committed to.
            </p>
          </div>

          <div className="grid items-stretch gap-5 md:grid-cols-3">
            <Card className="flex h-full flex-col justify-between">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-consistency-muted text-consistency-bright">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-white">
                  1. Pick Your Realistic Target
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Choose 2 to 6 active days per week. Planned rest days are protected — no fragile 365-day daily streak anxiety.
                </p>
              </div>
              <div className="mt-5 rounded-xl border border-white/[0.07] bg-canvas px-3.5 py-2.5 text-[11px] font-medium text-consistency-bright">
                Monday-locked target prevents Sunday sandbagging
              </div>
            </Card>

            <Card className="flex h-full flex-col justify-between">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-xp-muted text-xp-bright">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-white">
                  2. Log or Auto-Sync Any Sport
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Log sets &amp; distance manually, upload screenshots via OCR confirmation, or sync Strava, Lyfta, and Hevy automatically.
                </p>
              </div>
              <div className="mt-5 rounded-xl border border-white/[0.07] bg-canvas px-3.5 py-2.5 text-[11px] font-medium text-xp-bright">
                Cross-app deduplication blocks double-XP
              </div>
            </Card>

            <Card className="flex h-full flex-col justify-between">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-improve-muted text-improve-bright">
                  <Users className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-white">
                  3. Compete Fairly With Friends
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Invite 4–15 friends via WhatsApp, launch 7-day consistency pacts, and export privacy-safe 1080×1920 Story cards.
                </p>
              </div>
              <div className="mt-5 rounded-xl border border-white/[0.07] bg-canvas px-3.5 py-2.5 text-[11px] font-medium text-improve-bright">
                Body weight &amp; GPS hidden by default
              </div>
            </Card>
          </div>
        </section>

        {/* 4. HEVY-INSPIRED 50/50 SPLIT WITH EMBEDDED TABULAR SET LOGGER UI */}
        <section id="logger" className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <Badge tone="consistency">Frictionless Activity Ingestion</Badge>
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Tabular Gym Set Logging, Smooth Cardio XP &amp; Screenshot OCR
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              Compare an intense 50-minute gym session fairly against a 5 km run or 30-minute yoga flow. Our server-governed XP engine aggregates daily volume per sport and enforces a healthy 100 XP daily cap.
            </p>
            <ul className="space-y-2.5 pt-2 text-xs text-slate-300">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-consistency-bright" />
                <span>
                  <strong>Gym Qualification:</strong> ≥3 distinct exercises &amp; ≥6 working sets (warm-ups excluded) + Epley 1RM PB detection.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-consistency-bright" />
                <span>
                  <strong>Screenshot OCR &amp; CSV:</strong> Extract workouts from Apple Fitness, Google Fit, Cult.fit, or Strong with mandatory user review.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-consistency-bright" />
                <span>
                  <strong>Zero Double-Dipping:</strong> A Lyfta lift auto-posted to Strava merges cleanly into one canonical workout.
                </span>
              </li>
            </ul>
          </div>

          {/* Embedded Tabular Set Logger Visual Preview */}
          <Card className="space-y-3 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <div className="text-xs font-bold text-white">Barbell Bench Press</div>
                <div className="text-[11px] text-slate-400">
                  Upper Body Push • Lyfta + Strava Deduplicated
                </div>
              </div>
              <Badge tone="xp">+45 XP (Max Gym Session)</Badge>
            </div>

            <div className="grid grid-cols-[44px_1fr_72px_72px] items-center gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <span>Set</span>
              <span>Type / Baseline</span>
              <span className="text-center">Kg</span>
              <span className="text-center">Reps</span>
            </div>

            {[
              { tag: "W", warm: true, prev: "Warm-up excluded", kg: "40", reps: "10" },
              { tag: "1", warm: false, prev: "Prev 75kg × 8", kg: "75", reps: "8" },
              { tag: "2", warm: false, prev: "Prev 80kg × 6", kg: "80", reps: "6" },
              { tag: "3", warm: false, prev: "New Verified PB (+5 XP)", kg: "82.5", reps: "5" }
            ].map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-[44px_1fr_72px_72px] items-center gap-2 rounded-xl border border-white/[0.06] bg-canvas px-2.5 py-2 text-xs"
              >
                <span
                  className={`inline-flex h-7 w-9 items-center justify-center rounded-lg font-extrabold tabular-nums ${
                    row.warm
                      ? "bg-amber-500/15 text-amber-300"
                      : "bg-consistency-muted text-consistency-bright"
                  }`}
                >
                  {row.tag}
                </span>
                <span className="truncate text-slate-300">{row.prev}</span>
                <span className="rounded-lg bg-canvas-elevated py-1 text-center font-bold text-white tabular-nums">
                  {row.kg}
                </span>
                <span className="rounded-lg bg-canvas-elevated py-1 text-center font-bold text-white tabular-nums">
                  {row.reps}
                </span>
              </div>
            ))}
          </Card>
        </section>

        {/* 5. LINEAR-INSPIRED 2x2 EQUAL-HEIGHT BENTO FOR FOUR LEADERBOARDS */}
        <section id="leaderboards" className="space-y-8">
          <div className="max-w-2xl">
            <Badge tone="improve">Core Differentiator</Badge>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Four Fair Leaderboards — Zero Hardcore Athlete Domination
            </h2>
          </div>

          <div className="grid items-stretch gap-5 md:grid-cols-2">
            <Card className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone="consistency">Board 1 • Default</Badge>
                  <Trophy className="h-4 w-4 text-consistency-bright" />
                </div>
                <h3 className="mt-3 text-lg font-bold text-white">Consistency Leaderboard</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Ranks target-completion percentage so a beginner completing 4/4 walks ties an athlete completing 5/5 runs at 100%.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.07] bg-canvas px-3.5 py-2.5 text-xs">
                <span className="text-slate-300">Co-Rank #1: 4/4 Days &amp; 5/5 Days</span>
                <strong className="text-consistency-bright">100% Tied</strong>
              </div>
            </Card>

            <Card className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone="improve">Board 2 • Self-Referenced</Badge>
                  <TrendingUp className="h-4 w-4 text-improve-bright" />
                </div>
                <h3 className="mt-3 text-lg font-bold text-white">
                  Personal Improvement Leaderboard
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Compares your rolling 30-day effort against your own prior 30-day baseline, protected by an anti-sandbagging floor.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.07] bg-canvas px-3.5 py-2.5 text-xs">
                <span className="text-slate-300">Sneha D. (Beginner Walker)</span>
                <strong className="text-improve-bright">+31.8% (#1)</strong>
              </div>
            </Card>

            <Card className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone="xp">Board 3 • Healthy Ceiling</Badge>
                  <ShieldCheck className="h-4 w-4 text-xp-bright" />
                </div>
                <h3 className="mt-3 text-lg font-bold text-white">
                  Overall Achievement (XP) Board
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Daily, Weekly, Monthly, and All-Time XP rankings governed by a configurable 100 XP daily cap that prevents overtraining.
                </p>
              </div>
              <div className="mt-4 space-y-1.5 rounded-xl border border-white/[0.07] bg-canvas px-3.5 py-2.5 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Healthy Daily XP Cap</span>
                  <strong className="text-xp-bright">100 / 100 XP</strong>
                </div>
                <div className="h-1.5 w-full rounded-full bg-xp" />
              </div>
            </Card>

            <Card className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone="neutral">Board 4 • 10 Categories</Badge>
                  <HeartHandshake className="h-4 w-4 text-emerald-300" />
                </div>
                <h3 className="mt-3 text-lg font-bold text-white">
                  Activity-Specific Leaderboards
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Dedicated boards for Running, Walking, Cycling, Gym Working Sets, Yoga, HIIT, Swimming, Hiking, and Sports using comparable units only.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <Badge tone="neutral">Run: km</Badge>
                <Badge tone="neutral">Gym: working sets</Badge>
                <Badge tone="neutral">Swim: m</Badge>
                <Badge tone="neutral">Yoga: min</Badge>
              </div>
            </Card>
          </div>
        </section>

        {/* 6. SQUADS, CHALLENGES & PRIVACY-SAFE VIRAL SHARE STUDIO */}
        <section className="grid items-stretch gap-5 md:grid-cols-3">
          <Card className="flex h-full flex-col justify-between">
            <div>
              <Users className="h-5 w-5 text-consistency-bright" />
              <h3 className="mt-3 text-base font-bold text-white">Private 4–15 Friend Squads</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Generate expiring WhatsApp invite links in one tap and cheer squadmates on a distraction-free accountability feed.
              </p>
            </div>
          </Card>

          <Card className="flex h-full flex-col justify-between">
            <div>
              <Flame className="h-5 w-5 text-xp-bright" />
              <h3 className="mt-3 text-base font-bold text-white">8 Custom Challenge Modes</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Run weekly consistency pacts, 100 km squad walking relays, gym set challenges, or personal improvement sprints.
              </p>
            </div>
          </Card>

          <Card className="flex h-full flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <Share2 className="h-5 w-5 text-improve-bright" />
                <Badge tone="neutral">
                  <Lock className="h-3 w-3" />
                  <span>Privacy First</span>
                </Badge>
              </div>
              <h3 className="mt-3 text-base font-bold text-white">
                1080×1080 Stickers &amp; 1080×1920 Stories
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Generated 100% locally in your browser via HTML5 Canvas with GPS &amp; body measurements stripped automatically.
              </p>
            </div>
          </Card>
        </section>

        {/* 7. EQUAL-HEIGHT 2x2 FAQ GRID */}
        <section id="faq" className="space-y-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="grid items-stretch gap-4 md:grid-cols-2">
            {FAQS.map((item, i) => (
              <Card key={i} className="flex h-full flex-col justify-start">
                <h3 className="text-sm font-bold text-white">{item.q}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{item.a}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* 8. BOTTOM CONVERSION CTA — Clean Full-Width Mobile Stack, Matched 48px Height */}
        <section className="rounded-3xl border border-emerald-500/30 bg-canvas-elevated p-8 text-center sm:p-12">
          <Badge tone="consistency">Free To Use • Mobile-First PWA</Badge>
          <h2 className="mx-auto mt-4 max-w-2xl text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            Gym, Yoga, Home Workout, or a Walk — Every Day You Move Counts.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-slate-300">
            Jump into the live interactive dashboard, log a workout, and invite your squad today.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              href="/register"
              className="inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-consistency px-6 text-sm font-bold leading-none text-slate-950 transition hover:bg-consistency-bright sm:w-auto"
            >
              <span>Create Free Account</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
            <button
              type="button"
              disabled={launchingDemo}
              onClick={() => void handleOpenLiveApp()}
              className="inline-flex h-12 w-full items-center justify-center whitespace-nowrap rounded-xl border border-white/15 bg-canvas px-6 text-sm font-semibold leading-none text-white transition hover:border-white/25 hover:bg-canvas-subtle sm:w-auto"
            >
              {isAuthenticated ? "Enter User Dashboard" : "Explore Live Demo"}
            </button>
          </div>
        </section>
      </main>

      {/* FOOTER — Locked max-w-6xl Container */}
      <footer className="border-t border-white/[0.08] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>FitDuel • Consistency, Community &amp; Self-Improvement</span>
          <span>Non-medical social fitness tracking platform • Timezone: Asia/Kolkata</span>
        </div>
      </footer>
    </div>
  );
}
