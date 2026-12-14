"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_CATEGORY_META,
  type ActivityCategory,
  type CalculableExercise,
  DEFAULT_SCORING_RULES_V1,
  evaluateDailyActivityBucket
} from "@fitduel/shared";
import {
  Camera,
  CheckCircle2,
  FileSpreadsheet,
  Link2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X
} from "lucide-react";
import { ResponsiveAppShell } from "@/components/layout/ResponsiveAppShell";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  SegmentedTabs,
  Skeleton,
  SuccessBanner
} from "@/components/ui/primitives";
import { usePreviewStore } from "@/context/PreviewStoreContext";

type LoggingMode = "MANUAL" | "SCREENSHOT_OCR" | "CSV_IMPORT" | "APP_SYNC";

const DEFAULT_GYM_EXERCISES: CalculableExercise[] = [
  {
    exerciseCode: "squat",
    exerciseName: "Barbell Back Squat",
    sets: [
      { isWarmup: true, reps: 10, weightKg: 40 },
      { isWarmup: false, reps: 8, weightKg: 80 },
      { isWarmup: false, reps: 8, weightKg: 85 },
      { isWarmup: false, reps: 6, weightKg: 90 }
    ]
  },
  {
    exerciseCode: "rdl",
    exerciseName: "Romanian Deadlift",
    sets: [
      { isWarmup: false, reps: 10, weightKg: 70 },
      { isWarmup: false, reps: 10, weightKg: 70 }
    ]
  },
  {
    exerciseCode: "leg_press",
    exerciseName: "Incline Leg Press",
    sets: [
      { isWarmup: false, reps: 12, weightKg: 140 },
      { isWarmup: false, reps: 12, weightKg: 140 }
    ]
  }
];

export default function AddActivityPage() {
  const router = useRouter();
  const {
    currentUserId,
    activities,
    logActivity,
    userProfile,
    updatePrivacyAndIntegrations,
    screenState,
    setScreenState
  } = usePreviewStore();

  const [mode, setMode] = useState<LoggingMode>("MANUAL");
  const [category, setCategory] = useState<ActivityCategory>("RUNNING");
  const [title, setTitle] = useState("Morning Consistency 5K");
  const [localDate, setLocalDate] = useState("2026-12-15");
  const [durationMinutes, setDurationMinutes] = useState(32);
  const [distanceInput, setDistanceInput] = useState(5.2);
  const [roundsInput, setRoundsInput] = useState(4);
  const [notes, setNotes] = useState("Felt strong and steady throughout.");
  const [gymPb, setGymPb] = useState(false);
  const [exercises, setExercises] = useState<CalculableExercise[]>(DEFAULT_GYM_EXERCISES);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const [ocrExtracted, setOcrExtracted] = useState<{
    sourceApp: string;
    category: ActivityCategory;
    title: string;
    durationMinutes: number;
    distanceKm: number;
    caloriesInfo: number;
  } | null>(null);

  const [csvRows, setCsvRows] = useState<
    Array<{
      date: string;
      category: ActivityCategory;
      title: string;
      durationMin: number;
      distanceKm: number;
      isDuplicate: boolean;
    }>
  >([]);

  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const meta = ACTIVITY_CATEGORY_META[category];

  function handleSelectCategory(next: ActivityCategory) {
    setCategory(next);
    setSavedBanner(null);
    if (next === "GYM_WEIGHT_TRAINING") {
      setTitle("Lower Body Strength Session");
      setDurationMinutes(50);
    } else if (next === "RUNNING") {
      setTitle("Morning Consistency 5K");
      setDistanceInput(5.2);
      setDurationMinutes(32);
    } else if (next === "WALKING") {
      setTitle("Evening Brisk Walk");
      setDistanceInput(4.0);
      setDurationMinutes(45);
    } else if (next === "CYCLING") {
      setTitle("City Endurance Ride");
      setDistanceInput(16.0);
      setDurationMinutes(45);
    } else if (next === "SWIMMING") {
      setTitle("Lap Pool Session");
      setDistanceInput(1000);
      setDurationMinutes(35);
    } else if (next === "YOGA_MOBILITY") {
      setTitle("Full Body Mobility & Recovery Flow");
      setDurationMinutes(30);
    } else if (next === "HIIT") {
      setTitle("25-Min Metabolic Conditioning");
      setDurationMinutes(25);
    } else if (next === "HOME_WORKOUT") {
      setTitle("Bodyweight Circuit Workout");
      setDurationMinutes(25);
      setRoundsInput(4);
    } else if (next === "HIKING") {
      setTitle("Weekend Trail Hike");
      setDistanceInput(6.5);
      setDurationMinutes(110);
    } else {
      setTitle(`${ACTIVITY_CATEGORY_META[next].shortLabel} Session`);
      setDurationMinutes(45);
    }
  }

  const distanceMeters = useMemo(() => {
    if (meta.measurementKind !== "DISTANCE") return undefined;
    return category === "SWIMMING" ? Math.round(distanceInput) : Math.round(distanceInput * 1000);
  }, [category, distanceInput, meta.measurementKind]);

  const liveXpPreview = useMemo(() => {
    const sameDayExisting = activities.filter(
      (a) => a.userId === currentUserId && a.localDate === localDate
    );
    const before = evaluateDailyActivityBucket(sameDayExisting, DEFAULT_SCORING_RULES_V1);
    const candidate = {
      category,
      localDate,
      durationSeconds: Math.max(durationMinutes, 1) * 60,
      distanceMeters,
      lapsOrRounds: category === "HOME_WORKOUT" ? roundsInput : undefined,
      hasVerifiedPersonalBest: category === "GYM_WEIGHT_TRAINING" ? gymPb : false,
      exercises: category === "GYM_WEIGHT_TRAINING" ? exercises : undefined
    };
    const after = evaluateDailyActivityBucket(
      [...sameDayExisting, candidate],
      DEFAULT_SCORING_RULES_V1
    );
    return {
      incrementalXp: Math.max(after.awardedDailyXp - before.awardedDailyXp, 0),
      dayTotalAfter: after.awardedDailyXp,
      dailyCapApplied: after.dailyCapApplied,
      explanation: after.explanations[after.explanations.length - 1] ?? ""
    };
  }, [
    activities,
    currentUserId,
    localDate,
    category,
    durationMinutes,
    distanceMeters,
    roundsInput,
    gymPb,
    exercises
  ]);

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = logActivity({
      category,
      title: title.trim() || `${meta.shortLabel} Workout`,
      description: notes.trim() || "Logged via FitDuel Activity Tracker.",
      localDate,
      startTimeLabel: "06:45 AM",
      durationSeconds: Math.max(durationMinutes, 1) * 60,
      distanceMeters,
      lapsOrRounds: category === "HOME_WORKOUT" ? roundsInput : undefined,
      hasVerifiedPersonalBest: category === "GYM_WEIGHT_TRAINING" ? gymPb : false,
      exercises: category === "GYM_WEIGHT_TRAINING" ? exercises : undefined,
      verificationStatus: "MANUAL_ATTESTED",
      sourceLabel: "Manual Log"
    });
    setSavedBanner(
      `Workout saved! Earned +${res.awardedXp} XP${
        res.dailyCapApplied ? " (100 XP daily cap reached)" : ""
      }. Dashboard & Squad Leaderboards updated!`
    );
  }

  function handleSimulateOcrExtract(preset: "APPLE_FITNESS" | "STRONG_GYM" | "CULT_HIIT") {
    if (preset === "APPLE_FITNESS") {
      setOcrExtracted({
        sourceApp: "Apple Fitness Screenshot",
        category: "RUNNING",
        title: "Apple Watch Outdoor Run",
        durationMinutes: 34,
        distanceKm: 5.65,
        caloriesInfo: 390
      });
    } else if (preset === "STRONG_GYM") {
      setOcrExtracted({
        sourceApp: "Strong / Lyfta Summary Screenshot",
        category: "HOME_WORKOUT",
        title: "Full Body Dumbbell Circuit",
        durationMinutes: 38,
        distanceKm: 0,
        caloriesInfo: 310
      });
    } else {
      setOcrExtracted({
        sourceApp: "Cult.fit Class Summary Screenshot",
        category: "HIIT",
        title: "HRX Conditioning Class",
        durationMinutes: 45,
        distanceKm: 0,
        caloriesInfo: 440
      });
    }
  }

  function handleConfirmOcr() {
    if (!ocrExtracted) return;
    const res = logActivity({
      category: ocrExtracted.category,
      title: ocrExtracted.title,
      description: `Extracted from ${ocrExtracted.sourceApp} (${ocrExtracted.caloriesInfo} kcal informational) and confirmed by user.`,
      localDate: "2026-12-15",
      startTimeLabel: "07:30 AM",
      durationSeconds: ocrExtracted.durationMinutes * 60,
      distanceMeters:
        ocrExtracted.distanceKm > 0 ? Math.round(ocrExtracted.distanceKm * 1000) : undefined,
      lapsOrRounds: ocrExtracted.category === "HOME_WORKOUT" ? 5 : undefined,
      verificationStatus: "SCREENSHOT_CONFIRMED",
      sourceLabel: "Screenshot OCR"
    });
    setOcrExtracted(null);
    setSavedBanner(
      `Screenshot confirmed & saved as SCREENSHOT_CONFIRMED (+${res.awardedXp} XP)!`
    );
  }

  function handleLoadSampleCsv() {
    setCsvRows([
      {
        date: "2026-12-13",
        category: "RUNNING",
        title: "Cubbon Park Tempo 5.4K (Already on Strava)",
        durationMin: 31,
        distanceKm: 5.4,
        isDuplicate: true
      },
      {
        date: "2026-12-15",
        category: "WALKING",
        title: "Lunchtime Steps Loop",
        durationMin: 38,
        distanceKm: 3.4,
        isDuplicate: false
      },
      {
        date: "2026-12-16",
        category: "CYCLING",
        title: "Morning Commute Ride",
        durationMin: 36,
        distanceKm: 12.0,
        isDuplicate: false
      }
    ]);
  }

  function handleConfirmCsvImport() {
    const nonDuplicates = csvRows.filter((r) => !r.isDuplicate);
    let totalXp = 0;
    for (const row of nonDuplicates) {
      const res = logActivity({
        category: row.category,
        title: row.title,
        description: "Imported via validated CSV column mapper.",
        localDate: row.date,
        startTimeLabel: "08:00 AM",
        durationSeconds: row.durationMin * 60,
        distanceMeters: Math.round(row.distanceKm * 1000),
        verificationStatus: "MANUAL_ATTESTED",
        sourceLabel: "CSV Import"
      });
      totalXp += res.awardedXp;
    }
    setCsvRows([]);
    setSavedBanner(
      `Imported ${nonDuplicates.length} valid CSV workouts (+${totalXp} XP) and skipped 1 duplicate!`
    );
  }

  return (
    <ResponsiveAppShell>
      <header className="mb-5">
        <Badge tone="xp">Server-Governed XP Engine v1</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Log Physical Activity
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Gym, Yoga, Home Workout, Sports, or a Walk — every qualifying workout advances your consistency target.
        </p>
      </header>

      {/* Uniform Segmented Mode Rail */}
      <SegmentedTabs
        className="mb-5"
        value={mode}
        onChange={setMode}
        options={[
          { value: "MANUAL", label: "Manual Log", icon: <Plus className="h-3.5 w-3.5" /> },
          { value: "SCREENSHOT_OCR", label: "Screenshot OCR", icon: <Camera className="h-3.5 w-3.5" /> },
          { value: "CSV_IMPORT", label: "CSV Upload", icon: <FileSpreadsheet className="h-3.5 w-3.5" /> },
          { value: "APP_SYNC", label: "Connected Apps", icon: <Link2 className="h-3.5 w-3.5" /> }
        ]}
      />

      {savedBanner ? (
        <div className="mb-5 space-y-2.5">
          <SuccessBanner message={savedBanner} />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push("/")}>
              View Updated Home Dashboard
            </Button>
            <Button variant="outline" size="sm" onClick={() => router.push("/leaderboards")}>
              Check Squad Leaderboard Rank
            </Button>
          </div>
        </div>
      ) : null}

      {screenState === "skeleton" ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : null}

      {screenState === "error" ? (
        <ErrorState
          message="Activity ingestion service temporarily unavailable."
          onRetry={() => setScreenState("ready")}
        />
      ) : null}

      {screenState !== "skeleton" && screenState !== "error" && mode === "MANUAL" ? (
        <form onSubmit={handleManualSubmit} className="grid items-start gap-5 lg:grid-cols-12">
          <Card className="space-y-5 lg:col-span-8">
            {/* Balanced Equal-Cell Category Grid (11 Categories + 1 Quick Walk Preset = 12 Equal Cells!) */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                1. Activity Category
              </label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {ACTIVITY_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleSelectCategory(cat)}
                    className={`inline-flex h-9 items-center justify-center rounded-xl border px-2.5 text-xs font-semibold transition ${
                      category === cat
                        ? "border-emerald-500 bg-consistency text-slate-950"
                        : "border-white/10 bg-canvas text-slate-300 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {ACTIVITY_CATEGORY_META[cat].shortLabel}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setCategory("WALKING");
                    setTitle("Quick 25m Recovery Walk");
                    setDistanceInput(2.2);
                    setDurationMinutes(25);
                  }}
                  className="inline-flex h-9 items-center justify-center rounded-xl border border-dashed border-emerald-500/40 bg-consistency-muted/20 px-2.5 text-xs font-semibold text-consistency-bright transition hover:bg-consistency-muted/40"
                >
                  25m Walk
                </button>
              </div>
            </div>

            {/* Uniform 40px (h-10) Form Controls */}
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Workout Title
                </label>
                <Input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Date</label>
                <Input
                  type="date"
                  required
                  value={localDate}
                  onChange={(e) => setLocalDate(e.target.value)}
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Duration (min)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={600}
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                />
              </div>
            </div>

            {/* Distance Sports Metric Box */}
            {meta.measurementKind === "DISTANCE" ? (
              <div className="rounded-xl border border-white/[0.08] bg-canvas p-4">
                <div className="grid items-center gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-consistency-bright">
                      Distance ({category === "SWIMMING" ? "Meters" : "Kilometres"})
                    </label>
                    <Input
                      type="number"
                      step={category === "SWIMMING" ? 25 : 0.1}
                      min={0}
                      value={distanceInput}
                      onChange={(e) => setDistanceInput(Number(e.target.value))}
                      className="bg-canvas-elevated tabular-nums"
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-slate-400">
                    Same-day sessions of the same sport combine automatically so splitting workouts never creates unfair bonus XP.
                  </p>
                </div>
              </div>
            ) : null}

            {/* Home Workout Rounds */}
            {category === "HOME_WORKOUT" ? (
              <div className="rounded-xl border border-white/[0.08] bg-canvas p-4">
                <label className="mb-1.5 block text-xs font-semibold text-consistency-bright">
                  Completed Exercises or Circuit Rounds (Min 3)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={roundsInput}
                  onChange={(e) => setRoundsInput(Number(e.target.value))}
                  className="max-w-xs bg-canvas-elevated tabular-nums"
                />
              </div>
            ) : null}

            {/* Hevy-Inspired 6-Column Tabular Gym Exercise & Working Set Builder */}
            {category === "GYM_WEIGHT_TRAINING" ? (
              <div className="space-y-3.5 rounded-xl border border-white/[0.08] bg-canvas p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-consistency-bright">
                      Gym Exercise &amp; Working Set Logger
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Qualifies at ≥3 distinct exercises &amp; ≥6 working sets (warm-up sets excluded).
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setExercises((prev) => [
                        ...prev,
                        {
                          exerciseCode: `ex_${Date.now()}`,
                          exerciseName: `Exercise ${prev.length + 1}`,
                          sets: [
                            { isWarmup: false, reps: 10, weightKg: 25 },
                            { isWarmup: false, reps: 10, weightKg: 25 }
                          ]
                        }
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Exercise</span>
                  </Button>
                </div>

                {exercises.map((ex, exIdx) => {
                  let workingCounter = 0;
                  return (
                    <div
                      key={ex.exerciseCode}
                      className="rounded-xl border border-white/[0.08] bg-canvas-elevated p-3.5"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <Input
                          controlSize="sm"
                          type="text"
                          value={ex.exerciseName}
                          onChange={(e) =>
                            setExercises((prev) =>
                              prev.map((item, idx) =>
                                idx === exIdx ? { ...item, exerciseName: e.target.value } : item
                              )
                            )
                          }
                          className="font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setExercises((prev) => prev.filter((_, idx) => idx !== exIdx))
                          }
                          aria-label="Remove exercise"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:border-rose-500/40 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Tabular Column Header Strip (Never Wraps on 390px Mobile!) */}
                      <div className="mb-1.5 grid grid-cols-[44px_1fr_72px_72px_32px] items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:grid-cols-[52px_1fr_92px_88px_36px]">
                        <span>Set</span>
                        <span>Type / Prev</span>
                        <span className="text-center">Kg</span>
                        <span className="text-center">Reps</span>
                        <span />
                      </div>

                      <div className="space-y-1.5">
                        {ex.sets.map((s, sIdx) => {
                          if (!s.isWarmup) workingCounter += 1;
                          const setBadgeLabel = s.isWarmup ? "W" : String(workingCounter);

                          return (
                            <div
                              key={sIdx}
                              className="grid grid-cols-[44px_1fr_72px_72px_32px] items-center gap-2 rounded-lg bg-canvas/70 px-1.5 py-1 sm:grid-cols-[52px_1fr_92px_88px_36px]"
                            >
                              <button
                                type="button"
                                title="Toggle Warm-up vs Working Set"
                                onClick={() =>
                                  setExercises((prev) =>
                                    prev.map((item, idx) =>
                                      idx !== exIdx
                                        ? item
                                        : {
                                            ...item,
                                            sets: item.sets.map((st, j) =>
                                              j === sIdx ? { ...st, isWarmup: !st.isWarmup } : st
                                            )
                                          }
                                    )
                                  )
                                }
                                className={`inline-flex h-8 w-10 items-center justify-center rounded-lg text-xs font-extrabold tabular-nums transition ${
                                  s.isWarmup
                                    ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
                                    : "bg-consistency-muted text-consistency-bright ring-1 ring-emerald-500/30"
                                }`}
                              >
                                {setBadgeLabel}
                              </button>

                              <span className="truncate text-xs text-slate-400">
                                {s.isWarmup ? "Warm-up" : "Working"}
                                <span className="hidden text-slate-500 sm:inline">
                                  {" "}
                                  • Prev {s.weightKg ?? 40}kg × {s.reps ?? 8}
                                </span>
                              </span>

                              <input
                                type="number"
                                min={0}
                                step={0.5}
                                aria-label="Weight in kg"
                                value={s.weightKg ?? 0}
                                onChange={(e) =>
                                  setExercises((prev) =>
                                    prev.map((item, idx) =>
                                      idx !== exIdx
                                        ? item
                                        : {
                                            ...item,
                                            sets: item.sets.map((st, j) =>
                                              j === sIdx
                                                ? { ...st, weightKg: Number(e.target.value) }
                                                : st
                                            )
                                          }
                                    )
                                  )
                                }
                                className="h-8 w-full rounded-lg border border-white/10 bg-canvas-elevated px-2 text-center text-xs font-semibold text-white tabular-nums focus:border-consistency focus:outline-none"
                              />

                              <input
                                type="number"
                                min={1}
                                aria-label="Repetitions"
                                value={s.reps ?? 8}
                                onChange={(e) =>
                                  setExercises((prev) =>
                                    prev.map((item, idx) =>
                                      idx !== exIdx
                                        ? item
                                        : {
                                            ...item,
                                            sets: item.sets.map((st, j) =>
                                              j === sIdx
                                                ? { ...st, reps: Number(e.target.value) }
                                                : st
                                            )
                                          }
                                    )
                                  )
                                }
                                className="h-8 w-full rounded-lg border border-white/10 bg-canvas-elevated px-2 text-center text-xs font-semibold text-white tabular-nums focus:border-consistency focus:outline-none"
                              />

                              <button
                                type="button"
                                aria-label="Delete set"
                                onClick={() =>
                                  setExercises((prev) =>
                                    prev.map((item, idx) =>
                                      idx !== exIdx
                                        ? item
                                        : {
                                            ...item,
                                            sets: item.sets.filter((_, j) => j !== sIdx)
                                          }
                                    )
                                  )
                                }
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-canvas-subtle hover:text-rose-400"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setExercises((prev) =>
                            prev.map((item, idx) =>
                              idx !== exIdx
                                ? item
                                : {
                                    ...item,
                                    sets: [
                                      ...item.sets,
                                      {
                                        isWarmup: false,
                                        reps: 8,
                                        weightKg:
                                          item.sets[item.sets.length - 1]?.weightKg ?? 40
                                      }
                                    ]
                                  }
                            )
                          )
                        }
                        className="mt-2.5 flex h-8 w-full items-center justify-center rounded-lg border border-dashed border-white/15 text-xs font-semibold text-consistency-bright transition hover:border-emerald-500/40 hover:bg-consistency-muted/20"
                      >
                        + Add Working Set (Tap Set # to toggle Warm-up W)
                      </button>
                    </div>
                  );
                })}

                <label className="flex items-center gap-2.5 pt-1 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={gymPb}
                    onChange={(e) => setGymPb(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span>Includes Verified Personal Best against ≥3 baseline sessions (+5 XP)</span>
                </label>
              </div>
            ) : null}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Workout Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-canvas px-3.5 py-2.5 text-xs text-white focus:border-consistency focus:outline-none"
              />
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full">
              <Sparkles className="h-4 w-4" />
              <span>Save Workout &amp; Award +{liveXpPreview.incrementalXp} XP</span>
            </Button>
          </Card>

          {/* Compact Sticky Live XP Preview Card — Self-Start Eliminates Empty Vertical Void */}
          <Card className="space-y-4 lg:sticky lg:top-6 lg:col-span-4">
            <div>
              <div className="flex items-center justify-between">
                <Badge tone="xp">Live XP Preview</Badge>
                <span className="text-xs font-medium text-slate-400 tabular-nums">{localDate}</span>
              </div>
              <div className="mt-3 text-4xl font-black leading-none text-xp-bright tabular-nums">
                +{liveXpPreview.incrementalXp} XP
              </div>
              <div className="mt-3">
                <div className="flex justify-between text-xs text-slate-400 tabular-nums">
                  <span>Daily Cap Usage</span>
                  <strong className="text-white">
                    {liveXpPreview.dayTotalAfter} / {DEFAULT_SCORING_RULES_V1.dailyXpCap} XP
                  </strong>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full rounded-full bg-xp transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        (liveXpPreview.dayTotalAfter / DEFAULT_SCORING_RULES_V1.dailyXpCap) * 100,
                        100
                      )}%`
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-canvas p-3.5 text-xs text-slate-300">
              <div className="font-semibold text-consistency-bright">Active Rule Breakdown</div>
              <p className="mt-1 leading-relaxed">{liveXpPreview.explanation}</p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-canvas p-3 text-[11px] leading-relaxed text-slate-400">
              Client XP values are never accepted by the API — the backend computes XP exclusively from raw workout metrics.
            </div>
          </Card>
        </form>
      ) : null}

      {/* Method B1: Screenshot OCR */}
      {screenState === "ready" && mode === "SCREENSHOT_OCR" ? (
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-white">
              Universal Fitness Screenshot Upload (OCR / Vision)
            </h2>
            <p className="text-xs text-slate-400">
              Supports Apple Fitness, Google Fit, Strong, Lyfta, and Cult.fit screenshots. Extracted metrics always require your confirmation before saving.
            </p>
          </div>

          <div className="rounded-2xl border border-dashed border-white/15 bg-canvas p-6 text-center">
            <input
              type="file"
              accept="image/*"
              onChange={() => handleSimulateOcrExtract("APPLE_FITNESS")}
              className="mx-auto block text-xs text-slate-400 file:mr-3 file:rounded-xl file:border-0 file:bg-consistency file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-slate-950"
            />
            <p className="mt-3 text-xs text-slate-400">
              Or test instant OCR extraction with a sample screenshot template:
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleSimulateOcrExtract("APPLE_FITNESS")}
              >
                Apple Fitness 5.65K Run
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleSimulateOcrExtract("STRONG_GYM")}
              >
                Strong / Lyfta Summary
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleSimulateOcrExtract("CULT_HIIT")}
              >
                Cult.fit HIIT Summary
              </Button>
            </div>
          </div>

          {ocrExtracted ? (
            <div className="space-y-3 rounded-2xl border border-emerald-500/40 bg-canvas p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="consistency">Extracted — Review &amp; Confirm</Badge>
                <span className="text-xs text-slate-400">{ocrExtracted.sourceApp}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Title</label>
                  <Input
                    type="text"
                    value={ocrExtracted.title}
                    onChange={(e) =>
                      setOcrExtracted({ ...ocrExtracted, title: e.target.value })
                    }
                    className="bg-canvas-elevated"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Duration (min)</label>
                  <Input
                    type="number"
                    value={ocrExtracted.durationMinutes}
                    onChange={(e) =>
                      setOcrExtracted({
                        ...ocrExtracted,
                        durationMinutes: Number(e.target.value)
                      })
                    }
                    className="bg-canvas-elevated"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Distance (km)</label>
                  <Input
                    type="number"
                    step={0.05}
                    value={ocrExtracted.distanceKm}
                    onChange={(e) =>
                      setOcrExtracted({
                        ...ocrExtracted,
                        distanceKm: Number(e.target.value)
                      })
                    }
                    className="bg-canvas-elevated"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-400">
                Detected Calories: {ocrExtracted.caloriesInfo} kcal (informational only). Tagged{" "}
                <code>SCREENSHOT_CONFIRMED</code>.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="primary" onClick={handleConfirmOcr}>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Confirm &amp; Save Workout</span>
                </Button>
                <Button type="button" variant="ghost" onClick={() => setOcrExtracted(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}
        </Card>
      ) : null}

      {/* Method B2: CSV Import */}
      {screenState === "ready" && mode === "CSV_IMPORT" ? (
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-white">
              CSV Workout Import &amp; Deduplication Preview
            </h2>
            <p className="text-xs text-slate-400">
              Map workout history columns, inspect duplicate matches, and confirm before importing.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-white/15 bg-canvas p-5">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleLoadSampleCsv}
              className="text-xs text-slate-400 file:mr-3 file:rounded-xl file:border-0 file:bg-consistency file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-slate-950"
            />
            <Button type="button" variant="outline" size="sm" onClick={handleLoadSampleCsv}>
              Load Sample 3-Row CSV
            </Button>
          </div>

          {csvRows.length > 0 ? (
            <div className="space-y-3">
              {csvRows.map((row, idx) => (
                <div
                  key={idx}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs ${
                    row.isDuplicate
                      ? "border-amber-500/40 bg-amber-950/20 text-amber-200"
                      : "border-white/[0.08] bg-canvas text-slate-200"
                  }`}
                >
                  <div>
                    <strong>{row.title}</strong> • {row.date} • {row.durationMin} min •{" "}
                    {row.distanceKm} km
                  </div>
                  <Badge tone={row.isDuplicate ? "xp" : "consistency"}>
                    {row.isDuplicate ? "Duplicate Skipped" : "Ready"}
                  </Badge>
                </div>
              ))}
              <Button type="button" variant="primary" onClick={handleConfirmCsvImport}>
                Confirm &amp; Import 2 Valid Workouts
              </Button>
            </div>
          ) : null}
        </Card>
      ) : null}

      {/* Method C: Connected Apps — Equal-Height Cards & Uniform 40px Buttons */}
      {screenState === "ready" && mode === "APP_SYNC" ? (
        <div className="space-y-4">
          {syncMessage ? <SuccessBanner message={syncMessage} /> : null}
          <div className="grid items-stretch gap-4 md:grid-cols-3">
            {(
              [
                {
                  key: "STRAVA",
                  name: "Strava OAuth 2.0",
                  desc: "Auto-imports Running, Walking, Cycling, Swimming & Hiking via signed webhooks."
                },
                {
                  key: "LYFTA",
                  name: "Lyfta REST API v1",
                  desc: "Imports gym exercises, working sets, reps & personal records via my.lyfta.app."
                },
                {
                  key: "HEVY",
                  name: "Hevy Developer API",
                  desc: "Connects via OAuth or Hevy Pro API key (api.hevyapp.com/v1/workouts)."
                }
              ] as const
            ).map((prov) => {
              const connected = userProfile.connectedProviders[prov.key];
              return (
                <Card key={prov.key} className="flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-white">{prov.name}</h3>
                      <Badge tone={connected ? "consistency" : "neutral"}>
                        {connected ? "Connected" : "Offline"}
                      </Badge>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">{prov.desc}</p>
                  </div>

                  <div className="mt-5 flex flex-col gap-2 pt-2">
                    <Button
                      type="button"
                      variant={connected ? "primary" : "outline"}
                      disabled={!connected}
                      onClick={() =>
                        setSyncMessage(
                          `${prov.name} synced! Cross-provider deduplicator verified 1 overlapping WeightTraining record (0 duplicate XP awarded).`
                        )
                      }
                      className="w-full"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>{connected ? "Sync Latest Activities" : "Connect to Enable Sync"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => updatePrivacyAndIntegrations({ toggleProvider: prov.key })}
                      className="w-full"
                    >
                      {connected ? "Disconnect Provider" : "Connect Account"}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}
    </ResponsiveAppShell>
  );
}
