"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Share2, Shield, X } from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { usePreviewStore } from "@/context/PreviewStoreContext";

type ShareTemplate = "STICKER_1080" | "STORY_1920" | "PODIUM_1920";

export function ShareCardModal({
  isOpen,
  onClose,
  headlineActivityTitle
}: {
  isOpen: boolean;
  onClose: () => void;
  headlineActivityTitle?: string;
}) {
  const { userProfile, activeSquad, computedSummary } = usePreviewStore();
  const [template, setTemplate] = useState<ShareTemplate>("STORY_1920");
  const [showImprovement, setShowImprovement] = useState(true);
  const [hideLocation, setHideLocation] = useState(true);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
      // Transparent Background Stat Sticker (1080 x 1080)
      ctx.fillStyle = "rgba(9, 13, 22, 0.86)";
      ctx.beginPath();
      ctx.roundRect(90, 140, 900, 800, 56);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#10B981";
      ctx.stroke();

      ctx.fillStyle = "#10B981";
      ctx.font = "bold 36px system-ui, sans-serif";
      ctx.fillText("FITDUEL • CONSISTENCY STICKER", 150, 240);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 76px system-ui, sans-serif";
      ctx.fillText(
        `${computedSummary.activeDaysThisWeek}/${userProfile.weeklyTargetDays} Active Days`,
        150,
        365
      );

      ctx.fillStyle = "#FB923C";
      ctx.font = "bold 64px system-ui, sans-serif";
      ctx.fillText(`+${computedSummary.weeklyXp} Weekly XP`, 150, 480);

      if (showImprovement) {
        ctx.fillStyle = "#A78BFA";
        ctx.font = "bold 48px system-ui, sans-serif";
        ctx.fillText(`+${computedSummary.improvement30dPct}% vs 30d Baseline`, 150, 575);
      }

      ctx.fillStyle = "#CBD5E1";
      ctx.font = "500 38px system-ui, sans-serif";
      ctx.fillText(
        headlineActivityTitle ? `Latest: ${headlineActivityTitle}` : `Squad: ${activeSquad.name}`,
        150,
        690
      );

      ctx.fillStyle = "#94A3B8";
      ctx.font = "500 30px system-ui, sans-serif";
      ctx.fillText("Showing Up Beats Showing Off • fitduel.app", 150, 845);
      return;
    }

    // Dark gradient background for 1080 x 1920 Story & Podium
    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, "#090D16");
    grad.addColorStop(0.5, "#111827");
    grad.addColorStop(1, "#06281E");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Safe-zone container (central 1080x1420 safe area)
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
      ctx.font = "bold 72px system-ui, sans-serif";
      ctx.fillText(headlineActivityTitle ?? "Weekly Consistency Check", 144, 485);

      ctx.fillStyle = "#94A3B8";
      ctx.font = "500 38px system-ui, sans-serif";
      ctx.fillText(
        `@${userProfile.username}${hideLocation ? "" : ` • ${userProfile.city}`}`,
        144,
        555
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
        760
      );
      ctx.fillStyle = "#E2E8F0";
      ctx.font = "600 44px system-ui, sans-serif";
      ctx.fillText(
        `${computedSummary.activeDaysThisWeek} of ${userProfile.weeklyTargetDays} Weekly Active Days`,
        144,
        835
      );

      ctx.fillStyle = "#FB923C";
      ctx.font = "bold 64px system-ui, sans-serif";
      ctx.fillText(`${computedSummary.weeklyXp} XP This Week`, 144, 1010);

      if (showImprovement) {
        ctx.fillStyle = "#A78BFA";
        ctx.font = "bold 52px system-ui, sans-serif";
        ctx.fillText(`+${computedSummary.improvement30dPct}% 30-Day Personal Growth`, 144, 1120);
      }

      ctx.fillStyle = "#94A3B8";
      ctx.font = "500 34px system-ui, sans-serif";
      ctx.fillText("Body weight & GPS coordinates hidden for privacy.", 144, 1510);
      ctx.fillStyle = "#10B981";
      ctx.fillText("The Social Leaderboard Where Showing Up Beats Showing Off", 144, 1575);
    } else {
      // Weekly Squad Podium (1080 x 1920)
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 68px system-ui, sans-serif";
      ctx.fillText(`${activeSquad.name} Podium`, 144, 470);

      ctx.fillStyle = "#94A3B8";
      ctx.font = "500 38px system-ui, sans-serif";
      ctx.fillText("Consistency Leaderboard • Monday–Sunday", 144, 540);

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
        ctx.font = "bold 54px system-ui, sans-serif";
        ctx.fillText(`#${idx + 1}  ${m.name}`, 185, y - 10);

        ctx.fillStyle = "#E2E8F0";
        ctx.font = "500 38px system-ui, sans-serif";
        ctx.fillText(
          `${m.activeDaysThisWeek}/${m.weeklyTargetDays} Active Days • ${pct}% Consistency • ${m.weeklyXp} XP`,
          185,
          y + 52
        );
      });

      ctx.fillStyle = "#10B981";
      ctx.font = "600 34px system-ui, sans-serif";
      ctx.fillText("Every Workout Counts • fitduel.app", 144, 1565);
    }
  }, [
    isOpen,
    template,
    showImprovement,
    hideLocation,
    computedSummary,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-canvas-border bg-canvas-elevated p-5">
        <div className="flex items-center justify-between border-b border-canvas-border pb-3">
          <div>
            <h3 className="text-lg font-bold text-white">Viral Share Card Studio</h3>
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
