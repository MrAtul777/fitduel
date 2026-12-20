"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Share2, Shield, X } from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { usePreviewStore } from "@/context/PreviewStoreContext";

type ShareTemplate = "STICKER_1080" | "STORY_1920" | "PODIUM_1920";

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  initialFontPx: number,
  fontWeight: string | number = "bold",
  minFontPx = 22
): void {
  let size = initialFontPx;
  while (size > minFontPx) {
    ctx.font = `${fontWeight} ${size}px system-ui, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) {
      break;
    }
    size -= 2;
  }
  ctx.font = `${fontWeight} ${size}px system-ui, sans-serif`;
  ctx.fillText(text, x, y, maxWidth);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !currentLine) {
      currentLine = candidate;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }

  const bounded = lines.slice(0, maxLines);
  if (lines.length > maxLines && bounded.length > 0) {
    bounded[bounded.length - 1] = `${bounded[bounded.length - 1]}…`;
  }

  bounded.forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight, maxWidth);
  });

  return bounded.length;
}

export function ShareCardModal({
  isOpen,
  onClose,
  headlineActivityTitle
}: {
  isOpen: boolean;
  onClose: () => void;
  headlineActivityTitle?: string;
}) {
  const { userProfile, activeSquad, computedSummary, athleteRank } = usePreviewStore();
  const [template, setTemplate] = useState<ShareTemplate>("STORY_1920");
  const [showImprovement, setShowImprovement] = useState(true);
  const [hideLocation, setHideLocation] = useState(true);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const isSquare = template === "STICKER_1080";
    canvas.width = 1080;
    canvas.height = isSquare ? 1080 : 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (template === "STICKER_1080") {
      // Card x=90..990 -> safe text x=150..930 (maxWidth = 780)
      const safeWidth = 780;
      ctx.fillStyle = "rgba(9, 13, 22, 0.86)";
      ctx.beginPath();
      ctx.roundRect(90, 140, 900, 800, 56);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#10B981";
      ctx.stroke();

      ctx.fillStyle = "#10B981";
      drawFittedText(
        ctx,
        `FITDUEL • ${athleteRank.current.title.toUpperCase()}`,
        150,
        240,
        safeWidth,
        36,
        "bold"
      );

      ctx.fillStyle = "#FFFFFF";
      drawFittedText(
        ctx,
        `${computedSummary.activeDaysThisWeek}/${userProfile.weeklyTargetDays} Active Days`,
        150,
        365,
        safeWidth,
        76,
        "bold"
      );

      ctx.fillStyle = "#FB923C";
      drawFittedText(
        ctx,
        `+${computedSummary.weeklyXp} Weekly XP`,
        150,
        480,
        safeWidth,
        64,
        "bold"
      );

      if (showImprovement) {
        ctx.fillStyle = "#A78BFA";
        drawFittedText(
          ctx,
          `+${computedSummary.improvement30dPct}% vs 30d Baseline`,
          150,
          575,
          safeWidth,
          48,
          "bold"
        );
      }

      ctx.fillStyle = "#CBD5E1";
      ctx.font = "500 36px system-ui, sans-serif";
      drawWrappedText(
        ctx,
        headlineActivityTitle ? `Latest: ${headlineActivityTitle}` : `Squad: ${activeSquad.name}`,
        150,
        680,
        safeWidth,
        46,
        2
      );

      ctx.fillStyle = "#94A3B8";
      drawFittedText(
        ctx,
        "Showing Up Beats Showing Off • fitduel.app",
        150,
        850,
        safeWidth,
        30,
        500
      );
      return;
    }

    // Dark gradient background for 1080 x 1920 Story & Podium
    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, "#090D16");
    grad.addColorStop(0.5, "#111827");
    grad.addColorStop(1, "#06281E");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Safe-zone container: x=84..996 (width 912) -> safe text x=144..936 (maxWidth = 792)
    const safeWidth = 792;
    ctx.fillStyle = "rgba(17, 24, 39, 0.9)";
    ctx.beginPath();
    ctx.roundRect(84, 260, 912, 1400, 48);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#243047";
    ctx.stroke();

    ctx.fillStyle = "#10B981";
    ctx.font = "bold 38px system-ui, sans-serif";
    ctx.fillText("FITDUEL", 144, 360);

    if (template === "STORY_1920") {
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 62px system-ui, sans-serif";
      const titleLines = drawWrappedText(
        ctx,
        headlineActivityTitle ?? "Weekly Consistency Check",
        144,
        465,
        safeWidth,
        72,
        2
      );
      const handleY = titleLines > 1 ? 605 : 545;

      ctx.fillStyle = "#94A3B8";
      drawFittedText(
        ctx,
        `@${userProfile.username} • ${athleteRank.current.title} (Lv ${computedSummary.levelInfo.level})${hideLocation ? "" : ` • ${userProfile.city}`}`,
        144,
        handleY,
        safeWidth,
        36,
        500
      );

      // Consistency Big Metric
      ctx.fillStyle = "#34D399";
      ctx.font = "bold 120px system-ui, sans-serif";
      ctx.fillText(
        `${Math.min(
          Math.round((computedSummary.activeDaysThisWeek / userProfile.weeklyTargetDays) * 100),
          100
        )}%`,
        144,
        790
      );
      ctx.fillStyle = "#E2E8F0";
      drawFittedText(
        ctx,
        `${computedSummary.activeDaysThisWeek} of ${userProfile.weeklyTargetDays} Weekly Active Days`,
        144,
        865,
        safeWidth,
        44,
        600
      );

      ctx.fillStyle = "#FB923C";
      drawFittedText(
        ctx,
        `${computedSummary.weeklyXp} XP This Week`,
        144,
        1030,
        safeWidth,
        64,
        "bold"
      );

      if (showImprovement) {
        ctx.fillStyle = "#A78BFA";
        drawFittedText(
          ctx,
          `+${computedSummary.improvement30dPct}% 30-Day Personal Growth`,
          144,
          1135,
          safeWidth,
          50,
          "bold"
        );
      }

      ctx.fillStyle = "#94A3B8";
      drawFittedText(
        ctx,
        "Body weight & GPS coordinates hidden for privacy.",
        144,
        1505,
        safeWidth,
        32,
        500
      );
      ctx.fillStyle = "#10B981";
      drawFittedText(
        ctx,
        "The Social Leaderboard Where Showing Up Beats Showing Off",
        144,
        1570,
        safeWidth,
        27,
        600,
        20
      );
    } else {
      // Weekly Squad Podium (1080 x 1920)
      ctx.fillStyle = "#FFFFFF";
      drawFittedText(ctx, `${activeSquad.name} Podium`, 144, 470, safeWidth, 64, "bold");

      ctx.fillStyle = "#94A3B8";
      drawFittedText(
        ctx,
        "Consistency Leaderboard • Monday–Sunday",
        144,
        540,
        safeWidth,
        38,
        500
      );

      const sorted = [...activeSquad.members]
        .sort((a, b) => {
          const sa = Math.min(a.activeDaysThisWeek / a.weeklyTargetDays, 1);
          const sb = Math.min(b.activeDaysThisWeek / b.weeklyTargetDays, 1);
          return sb - sa || b.targetStreakWeeks - a.targetStreakWeeks;
        })
        .slice(0, 3);

      sorted.forEach((m, idx) => {
        const y = 720 + idx * 240;
        const pct = Math.min(Math.round((m.activeDaysThisWeek / m.weeklyTargetDays) * 100), 100);
        ctx.fillStyle = idx === 0 ? "rgba(16, 185, 129, 0.16)" : "rgba(26, 35, 51, 0.9)";
        ctx.beginPath();
        ctx.roundRect(144, y - 95, 792, 185, 28);
        ctx.fill();

        ctx.fillStyle = "#34D399";
        drawFittedText(ctx, `#${idx + 1}  ${m.name}`, 185, y - 10, 710, 52, "bold");

        ctx.fillStyle = "#E2E8F0";
        drawFittedText(
          ctx,
          `${m.activeDaysThisWeek}/${m.weeklyTargetDays} Active Days • ${pct}% Consistency • ${m.weeklyXp} XP`,
          185,
          y + 52,
          710,
          34,
          500
        );
      });

      ctx.fillStyle = "#10B981";
      drawFittedText(ctx, "Every Workout Counts • fitduel.app", 144, 1565, safeWidth, 34, 600);
    }
  }, [
    isOpen,
    template,
    showImprovement,
    hideLocation,
    computedSummary,
    athleteRank,
    userProfile,
    activeSquad,
    headlineActivityTitle
  ]);

  if (!isOpen) return null;

  function handleDownloadPng() {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `fitduel-${template.toLowerCase()}.png`;
    link.href = url;
    link.click();
    setStatusNote("Downloaded high-resolution PNG card locally!");
  }

  async function handleNativeShare() {
    const shareText = `Showing up consistently on FitDuel! ${computedSummary.activeDaysThisWeek}/${userProfile.weeklyTargetDays} active days (${computedSummary.weeklyXp} XP) in ${activeSquad.name}.`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "FitDuel Progress", text: shareText });
        setStatusNote("Shared via device share sheet.");
        return;
      } catch {
        // user cancelled
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    setStatusNote("Opened WhatsApp share card message.");
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-studio-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-canvas-border bg-canvas-elevated p-5">
        <div className="flex items-center justify-between border-b border-canvas-border pb-3">
          <div>
            <h3 id="share-card-studio-title" className="text-lg font-bold text-white">
              Viral Share Card Studio
            </h3>
            <p className="text-xs text-slate-400">
              Generated 100% locally via HTML5 Canvas — zero private measurements exposed.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share studio"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-canvas-subtle hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant={template === "STORY_1920" ? "primary" : "outline"}
            onClick={() => setTemplate("STORY_1920")}
            className="text-xs"
          >
            Instagram Story (1080×1920)
          </Button>
          <Button
            variant={template === "STICKER_1080" ? "primary" : "outline"}
            onClick={() => setTemplate("STICKER_1080")}
            className="text-xs"
          >
            Transparent Sticker (1080×1080)
          </Button>
          <Button
            variant={template === "PODIUM_1920" ? "primary" : "outline"}
            onClick={() => setTemplate("PODIUM_1920")}
            className="text-xs"
          >
            Weekly Squad Podium (1080×1920)
          </Button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="flex items-center justify-center rounded-xl border border-canvas-border bg-canvas p-3">
            <canvas
              ref={canvasRef}
              className="max-h-80 w-auto rounded-lg border border-canvas-border shadow-lg"
            />
          </div>

          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-consistency-bright">
                <Shield className="h-4 w-4" />
                <span>Privacy Controls</span>
              </div>
              <label className="flex items-center justify-between rounded-xl border border-canvas-border bg-canvas px-3 py-2.5 text-xs">
                <span>Hide exact workout location &amp; city</span>
                <input
                  type="checkbox"
                  checked={hideLocation}
                  onChange={(e) => setHideLocation(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-canvas-border bg-canvas px-3 py-2.5 text-xs">
                <span>Include 30-day self-improvement badge</span>
                <input
                  type="checkbox"
                  checked={showImprovement}
                  onChange={(e) => setShowImprovement(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
              </label>
              <div className="rounded-xl border border-canvas-border bg-canvas p-3 text-xs text-slate-400">
                Body weight &amp; waist measurements are permanently excluded from share cards by default.
              </div>
              {statusNote ? <Badge tone="consistency">{statusNote}</Badge> : null}
            </div>

            <div className="flex flex-col gap-2">
              <Button variant="primary" onClick={handleDownloadPng}>
                <Download className="h-4 w-4" />
                Download PNG ({template === "STICKER_1080" ? "1080×1080" : "1080×1920"})
              </Button>
              <Button variant="outline" onClick={handleNativeShare}>
                <Share2 className="h-4 w-4" />
                Share to WhatsApp / Social
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
