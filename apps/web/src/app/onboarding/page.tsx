"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { Badge, Button, Card, ConsistencyRing, Input } from "@fitduel/ui";
import { usePreviewStore } from "@/context/PreviewStoreContext";

const GOAL_OPTIONS = [
  "Build Consistency & Strength",
  "Improve Running & Stamina",
  "Stay Active With Friends",
  "Mobility & Stress Recovery",
  "General Health & Daily Walks"
] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const { userProfile, updateUserProfile, computedSummary } = usePreviewStore();
  const [goal, setGoal] = useState<string>(userProfile.primaryGoalLabel);
  const [targetDays, setTargetDays] = useState<number>(userProfile.weeklyTargetDays);
  const [city, setCity] = useState<string>(userProfile.city);
  const [hideGps, setHideGps] = useState<boolean>(userProfile.hideExactLocation);
  const [hideWeight, setHideWeight] = useState<boolean>(userProfile.hideBodyMeasurements);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setGoal(userProfile.primaryGoalLabel);
    setTargetDays(userProfile.weeklyTargetDays);
    setCity(userProfile.city);
    setHideGps(userProfile.hideExactLocation);
    setHideWeight(userProfile.hideBodyMeasurements);
  }, [userProfile]);

  async function handleFinishOnboarding(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfile({
        primaryGoalLabel: goal,
        weeklyTargetDays: targetDays,
        city: city.trim() || userProfile.city,
        hideExactLocation: hideGps,
        hideBodyMeasurements: hideWeight,
        completeOnboarding: true
      });
      router.push("/");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-8 text-slate-100">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between">
        <Link href="/welcome" className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-consistency text-sm font-black text-slate-950">
            FD
          </span>
          <span className="text-lg font-bold tracking-tight text-white">FitDuel</span>
        </Link>
        <Badge tone="consistency">Step 2 of 2 • Personal Goal</Badge>
      </header>

      <main className="mx-auto mt-8 w-full max-w-3xl">
        <Card className="space-y-6 border-emerald-500/30 p-6">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Personalize Your Weekly Consistency Goal, {userProfile.fullName.split(" ")[0]}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Rest days are built in. Completing 4/4 active days ties 5/5 active days at 100% on the Squad Consistency Board.
            </p>
          </div>

          <form onSubmit={(e) => void handleFinishOnboarding(e)} className="space-y-6">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                1. Primary Fitness Focus
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                {GOAL_OPTIONS.map((opt) => {
                  const active = goal === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setGoal(opt)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                        active
                          ? "border-emerald-500 bg-consistency-muted text-consistency-bright"
                          : "border-white/10 bg-canvas text-slate-300 hover:border-white/25"
                      }`}
                    >
                      <span>{opt}</span>
                      {active ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid items-center gap-4 rounded-2xl border border-white/[0.08] bg-canvas p-4 sm:grid-cols-[auto_1fr]">
              <ConsistencyRing
                activeDays={Math.min(computedSummary.activeDaysThisWeek, targetDays)}
                targetDays={targetDays}
                size={96}
              />
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  2. Weekly Active-Day Target (2–6 Days)
                </label>
                <p className="mt-0.5 text-xs text-slate-400">
                  {7 - targetDays} rest &amp; recovery days protected every week.
                </p>
                <div className="mt-3 grid grid-cols-5 gap-2">
                  {[2, 3, 4, 5, 6].map((d) => (
                    <Button
                      key={d}
                      type="button"
                      size="sm"
                      variant={targetDays === d ? "primary" : "outline"}
                      onClick={() => setTargetDays(d)}
                      className="w-full"
                    >
                      {d}d/wk
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="onboard-city"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  City (Optional)
                </label>
                <Input
                  id="onboard-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bengaluru"
                />
              </div>
              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-300">
                  <Lock className="mr-1 inline h-3.5 w-3.5 text-improve-bright" />
                  Default Privacy Protections
                </span>
                <label className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-canvas px-3 py-2 text-xs">
                  <span>Hide exact workout GPS start/end</span>
                  <input
                    type="checkbox"
                    checked={hideGps}
                    onChange={(e) => setHideGps(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-canvas px-3 py-2 text-xs">
                  <span>Keep body measurements private</span>
                  <input
                    type="checkbox"
                    checked={hideWeight}
                    onChange={(e) => setHideWeight(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" isLoading={saving} className="w-full">
              <span>Launch My Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      </main>
    </div>
  );
}
