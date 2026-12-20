"use client";

import React, { useEffect, useState } from "react";
import { ACTIVITY_CATEGORY_META, REACTION_TYPES, type ReactionType } from "@fitduel/shared";
import { CheckCircle2, MessageSquare, Share2, Trash2, X } from "lucide-react";
import { Badge, Button, VerificationCaseBadge } from "@/components/ui/primitives";
import { type PreviewActivity, usePreviewStore } from "@/context/PreviewStoreContext";

const REACTION_EMOJI: Record<ReactionType, string> = {
  LIKE: "👍 Like",
  FIRE: "🔥 Fire",
  STRONG: "💪 Strong",
  CLAP: "👏 Clap",
  CONSISTENT: "✅ Consistent"
};

export function ActivityDetailModal({
  activity,
  onClose,
  onShare
}: {
  activity: PreviewActivity | null;
  onClose: () => void;
  onShare: (title: string) => void;
}) {
  const { currentUserId, toggleReaction, addComment, deleteActivity } = usePreviewStore();
  const [commentInput, setCommentInput] = useState("");

  useEffect(() => {
    if (!activity) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activity, onClose]);

  if (!activity) return null;
  const meta = ACTIVITY_CATEGORY_META[activity.category];
  const isOwner = activity.userId === currentUserId;

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activity || !commentInput.trim()) return;
    await addComment(activity.id, commentInput);
    setCommentInput("");
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-canvas-border bg-canvas-elevated p-5">
        <div className="flex items-start justify-between gap-3 border-b border-canvas-border pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="consistency">{meta.shortLabel}</Badge>
              <Badge tone="xp">+{activity.awardedXp} XP</Badge>
              <VerificationCaseBadge
                status={activity.verificationStatus}
                hasPersonalBest={activity.hasVerifiedPersonalBest}
              />
              <Badge tone="neutral">{activity.sourceLabel}</Badge>
            </div>
            <h3 id="activity-detail-modal-title" className="mt-2 text-xl font-bold text-white">
              {activity.title}
            </h3>
            <p className="text-xs text-slate-400">
              {activity.userName} (@{activity.username}) • {activity.localDate} at {activity.startTimeLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity details"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-canvas-subtle hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-300">{activity.description}</p>

        {/* Core Metrics Strip */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-canvas-border bg-canvas p-3">
            <div className="text-[11px] text-slate-400">Duration</div>
            <div className="mt-0.5 text-base font-bold text-white tabular-nums">
              {Math.round(activity.durationSeconds / 60)} min
            </div>
          </div>
          <div className="rounded-xl border border-canvas-border bg-canvas p-3">
            <div className="text-[11px] text-slate-400">
              {activity.distanceMeters ? "Distance" : "Verification"}
            </div>
            <div className="mt-0.5 text-base font-bold text-white tabular-nums">
              {activity.distanceMeters
                ? activity.category === "SWIMMING"
                  ? `${activity.distanceMeters} m`
                  : `${(activity.distanceMeters / 1000).toFixed(2)} km`
                : activity.verificationStatus.replace(/_/g, " ")}
            </div>
          </div>
          <div className="rounded-xl border border-canvas-border bg-canvas p-3">
            <div className="text-[11px] text-slate-400">XP Awarded</div>
            <div className="mt-0.5 flex items-center gap-1 text-base font-bold text-xp-bright tabular-nums">
              <span>+{activity.awardedXp} XP</span>
              {activity.hasVerifiedPersonalBest ? (
                <CheckCircle2 className="h-4 w-4 text-consistency-bright" />
              ) : null}
            </div>
          </div>
        </div>

        {/* Exercise & Sets Breakdown if Gym / Home Workout */}
        {activity.exercises && activity.exercises.length > 0 ? (
          <div className="mt-4 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Exercises &amp; Working Sets ({activity.exercises.length})
            </h4>
            {activity.exercises.map((ex, idx) => (
              <div key={`${ex.exerciseCode}-${idx}`} className="rounded-xl border border-canvas-border bg-canvas p-3">
                <div className="text-sm font-semibold text-white">{ex.exerciseName}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {ex.sets.map((s, sIdx) => (
                    <span
                      key={sIdx}
                      className={`rounded-lg px-2 py-0.5 text-xs tabular-nums ${
                        s.isWarmup
                          ? "border border-slate-700 bg-slate-800/60 text-slate-400"
                          : "border border-emerald-500/30 bg-consistency-muted text-consistency-bright"
                      }`}
                    >
                      {s.isWarmup ? "Warm-up: " : `Set ${sIdx + 1}: `}
                      {s.weightKg ? `${s.weightKg}kg × ` : ""}
                      {s.reps ?? 0} reps
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* Squad Encouragement Reactions */}
        <div className="mt-4 border-t border-canvas-border pt-3">
          <div className="text-xs font-semibold text-slate-400">Squad Reactions</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {REACTION_TYPES.map((rt) => {
              const voters = activity.reactions[rt] ?? [];
              const active = voters.includes(currentUserId);
              return (
                <button
                  key={rt}
                  type="button"
                  onClick={() => void toggleReaction(activity.id, rt)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-emerald-500 bg-consistency-muted text-consistency-bright"
                      : "border-canvas-border bg-canvas text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {REACTION_EMOJI[rt]} ({voters.length})
                </button>
              );
            })}
          </div>
        </div>

        {/* Comments */}
        <div className="mt-4 border-t border-canvas-border pt-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Comments ({activity.comments.length})</span>
          </div>
          <div className="space-y-2">
            {activity.comments.map((c) => (
              <div key={c.id} className="rounded-xl border border-canvas-border bg-canvas px-3 py-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <strong className="text-slate-200">{c.authorName}</strong>
                  <span>{c.createdAtLabel}</span>
                </div>
                <p className="mt-1 text-slate-300">{c.body}</p>
              </div>
            ))}
          </div>

          <form onSubmit={(e) => void handleCommentSubmit(e)} className="mt-3 flex gap-2">
            <input
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Encourage your squadmate..."
              className="flex-1 rounded-xl border border-canvas-border bg-canvas px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-consistency focus:outline-none"
            />
            <Button type="submit" variant="primary" disabled={!commentInput.trim()} className="py-2 text-xs">
              Post
            </Button>
          </form>
        </div>

        {/* Actions Footer */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-canvas-border pt-3">
          <Button variant="outline" onClick={() => onShare(activity.title)} className="text-xs">
            <Share2 className="h-4 w-4" />
            Generate Story / Sticker
          </Button>
          {isOwner ? (
            <Button
              variant="danger"
              onClick={() => {
                void deleteActivity(activity.id).then(() => onClose());
              }}
              className="text-xs"
            >
              <Trash2 className="h-4 w-4" />
              Delete &amp; Recalculate XP
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
