"use client";

import React, { useEffect, useState } from "react";
import {
  ACTIVITY_CATEGORY_META,
  computeLevelProgress,
  REACTION_TYPES,
  type ReactionType
} from "@fitduel/shared";
import {
  Check,
  Copy,
  Flame,
  MessageSquare,
  Plus,
  Share2,
  Shield,
  Users,
  X
} from "lucide-react";
import { ResponsiveAppShell } from "@/components/layout/ResponsiveAppShell";
import {
  AthleteRankBadge,
  Badge,
  Button,
  Card,
  ConsistencyCaseBadge,
  EmptyState,
  Input,
  RoleCaseBadge,
  SegmentedTabs,
  Select,
  SuccessBanner,
  VerificationCaseBadge
} from "@/components/ui/primitives";
import { ActivityDetailModal } from "@/components/activities/ActivityDetailModal";
import { ShareCardModal } from "@/components/share/ShareCardModal";
import { type PreviewActivity, usePreviewStore } from "@/context/PreviewStoreContext";

const REACTION_LABELS: Record<ReactionType, string> = {
  LIKE: "👍",
  FIRE: "🔥",
  STRONG: "💪",
  CLAP: "👏",
  CONSISTENT: "✅"
};

export default function SquadHubPage() {
  const {
    hydrated,
    isAuthenticated,
    currentUserId,
    activeSquad,
    squads,
    setActiveSquadId,
    joinSquadByToken,
    createSquad,
    activities,
    toggleReaction,
    challenges,
    toggleChallengeJoin,
    createChallenge,
    scoringRules
  } = usePreviewStore();

  const [subTab, setSubTab] = useState<"FEED" | "CHALLENGES" | "MEMBERS">("FEED");
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareHeadline, setShareHeadline] = useState<string | undefined>(undefined);

  const [newSquadOpen, setNewSquadOpen] = useState(false);
  const [squadName, setSquadName] = useState("");
  const [squadDesc, setSquadDesc] = useState("");
  const [squadPrivacy, setSquadPrivacy] = useState<"PRIVATE" | "INVITE_ONLY" | "PUBLIC_COMMUNITY">(
    "INVITE_ONLY"
  );

  const [newChallengeOpen, setNewChallengeOpen] = useState(false);
  const [chalTitle, setChalTitle] = useState("");
  const [chalType, setChalType] = useState("WEEKLY_CONSISTENCY");
  const [chalTarget, setChalTarget] = useState("5 Active Days This Week");
  const [siteOrigin, setSiteOrigin] = useState(
    process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000"
  );
  const [joinNotice, setJoinNotice] = useState<string | null>(null);

  useEffect(() => {
    setSiteOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return;
    const params = new URLSearchParams(window.location.search);
    const joinToken = params.get("join");
    if (joinToken) {
      void joinSquadByToken(joinToken).then((matched) => {
        if (matched) {
          setJoinNotice(`Switched to "${matched.name}" via squad invite link!`);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isAuthenticated]);

  useEffect(() => {
    if (!newSquadOpen && !newChallengeOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (newSquadOpen) setNewSquadOpen(false);
        if (newChallengeOpen) setNewChallengeOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [newSquadOpen, newChallengeOpen]);

  const inviteUrl = `${siteOrigin}/squad?join=${activeSquad.inviteToken}`;
  const whatsappMessage = `Join my fitness squad "${activeSquad.name}" on FitDuel! Let's stay consistent together: ${inviteUrl}`;

  const squadMemberIds = new Set(activeSquad.members.map((m) => m.userId));
  const squadFeed = activities.filter((a) => squadMemberIds.has(a.userId));
  const squadChallenges = challenges.filter((c) => c.squadId === activeSquad.id);
  const selectedActivity: PreviewActivity | null =
    activities.find((a) => a.id === selectedActivityId) ?? null;

  async function handleCopyInvite() {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2500);
    } catch {
      setCopiedInvite(true);
    }
  }

  async function handleCreateSquad(e: React.FormEvent) {
    e.preventDefault();
    if (!squadName.trim()) return;
    await createSquad({ name: squadName, description: squadDesc, privacy: squadPrivacy });
    setSquadName("");
    setSquadDesc("");
    setNewSquadOpen(false);
  }

  async function handleCreateChallenge(e: React.FormEvent) {
    e.preventDefault();
    if (!chalTitle.trim()) return;
    await createChallenge({
      title: chalTitle.trim(),
      challengeType: chalType,
      description: "Private squad accountability challenge created by squad member.",
      targetLabel: chalTarget.trim() || "100% Weekly Target",
      rewardXp: 40
    });
    setChalTitle("");
    setNewChallengeOpen(false);
  }

  return (
    <ResponsiveAppShell>
      {/* Squad Header — Uniform 40px Select & Action Button */}
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="consistency">
              {activeSquad.members.length} / {activeSquad.maxMembers} Members
            </Badge>
            <Badge tone="neutral">{activeSquad.privacy.replace("_", " ")}</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {activeSquad.name}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">{activeSquad.description}</p>
        </div>

        <div className="flex items-center gap-2">
          <Select
            aria-label="Switch squad"
            value={activeSquad.id}
            onChange={(e) => setActiveSquadId(e.target.value)}
          >
            {squads.map((sq) => (
              <option key={sq.id} value={sq.id}>
                {sq.name}
              </option>
            ))}
          </Select>
          <Button variant="primary" size="md" onClick={() => setNewSquadOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>New Squad</span>
          </Button>
        </div>
      </header>

      {/* WhatsApp & Copy Invite Banner — Identical 40px Height Controls */}
      {joinNotice ? (
        <div className="mb-4">
          <SuccessBanner message={joinNotice} />
        </div>
      ) : null}
      <Card className="mb-5 border-emerald-500/30">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white">
              Invite Friends to {activeSquad.name} (Core Squad Size: 4–15)
            </h2>
            <p className="mt-1 truncate text-xs text-slate-400">
              &ldquo;Join my fitness squad! Let&apos;s stay consistent together.&rdquo; •{" "}
              <code className="text-consistency-bright">{inviteUrl}</code>
            </p>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
            <Button variant="outline" size="md" onClick={handleCopyInvite} className="w-full sm:w-auto">
              {copiedInvite ? (
                <Check className="h-4 w-4 text-consistency-bright" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copiedInvite ? "Copied!" : "Copy Invite"}</span>
            </Button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-consistency px-4 text-xs font-semibold leading-none text-slate-950 transition hover:bg-consistency-bright sm:w-auto sm:text-sm"
            >
              <Share2 className="h-4 w-4 shrink-0" />
              <span>WhatsApp Invite</span>
            </a>
          </div>
        </div>
      </Card>

      {/* Uniform Single-Line Sub-Navigation Tabs */}
      <SegmentedTabs
        className="mb-5"
        value={subTab}
        onChange={setSubTab}
        options={[
          { value: "FEED", label: `Feed (${squadFeed.length})` },
          { value: "CHALLENGES", label: `Challenges (${squadChallenges.length})` },
          { value: "MEMBERS", label: `Members (${activeSquad.members.length})` }
        ]}
      />

      {/* SUB-TAB 1: STRAVA-INSPIRED ACCOUNTABILITY FEED */}
      {subTab === "FEED" ? (
        <div className="space-y-3.5">
          {squadFeed.map((act) => {
            const meta = ACTIVITY_CATEGORY_META[act.category];
            return (
              <Card key={act.id}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-canvas-subtle text-xs font-bold text-consistency-bright">
                      {act.userAvatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">
                        {act.userName}{" "}
                        <span className="font-normal text-slate-400">@{act.username}</span>
                      </div>
                      <div className="truncate text-xs text-slate-400">
                        {act.localDate} • {act.startTimeLabel} • {act.sourceLabel}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    <VerificationCaseBadge
                      status={act.verificationStatus}
                      hasPersonalBest={act.hasVerifiedPersonalBest}
                      compact
                    />
                    <Badge tone="neutral">{meta.shortLabel}</Badge>
                    <Badge tone="xp">+{act.awardedXp} XP</Badge>
                  </div>
                </div>

                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setSelectedActivityId(act.id)}
                    className="text-left text-base font-bold text-white transition hover:text-consistency-bright"
                  >
                    {act.title}
                  </button>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{act.description}</p>
                </div>

                {/* Strava-Style 3-Column Workout Metric Strip */}
                <div className="mt-3.5 grid grid-cols-3 divide-x divide-white/[0.08] rounded-xl border border-white/[0.08] bg-canvas py-2.5 text-center">
                  <div className="px-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Duration
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-white tabular-nums">
                      {Math.round(act.durationSeconds / 60)}m
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {act.distanceMeters ? "Distance" : act.exercises ? "Exercises" : "Category"}
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-white tabular-nums">
                      {act.distanceMeters
                        ? act.category === "SWIMMING"
                          ? `${act.distanceMeters}m`
                          : `${(act.distanceMeters / 1000).toFixed(2)} km`
                        : act.exercises
                          ? `${act.exercises.length} lifts`
                          : meta.shortLabel}
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      XP Earned
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-xp-bright tabular-nums">
                      +{act.awardedXp} XP
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {REACTION_TYPES.map((rt) => {
                      const voters = act.reactions[rt] ?? [];
                      const reacted = voters.includes(currentUserId);
                      return (
                        <button
                          key={rt}
                          type="button"
                          onClick={() => void toggleReaction(act.id, rt)}
                          className={`inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-xs font-medium tabular-nums transition ${
                            reacted
                              ? "border-emerald-500 bg-consistency-muted text-consistency-bright"
                              : "border-white/10 bg-canvas text-slate-300 hover:border-white/25"
                          }`}
                        >
                          <span>{REACTION_LABELS[rt]}</span>
                          <span>{voters.length}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedActivityId(act.id)}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>{act.comments.length} Comments</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShareHeadline(act.title);
                        setShareOpen(true);
                      }}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>Share</span>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* SUB-TAB 2: CHALLENGES — Uniform Button Heights */}
      {subTab === "CHALLENGES" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-400">
              Compete in weekly consistency, distance relays, or personal improvement pacts.
            </p>
            <Button variant="secondary" size="md" onClick={() => setNewChallengeOpen(true)}>
              <Flame className="h-4 w-4" />
              <span>Create Challenge</span>
            </Button>
          </div>

          {squadChallenges.length === 0 ? (
            <EmptyState
              title="No active challenges in this squad yet"
              description="Start a 7-day consistency pact or walking distance challenge for your friends."
              actionLabel="Create First Challenge"
              onAction={() => setNewChallengeOpen(true)}
            />
          ) : (
            squadChallenges.map((c) => (
              <Card key={c.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="improve">{c.challengeType.replace(/_/g, " ")}</Badge>
                      <Badge tone="xp">+{c.rewardXp} XP</Badge>
                      <span className="text-xs text-slate-400">{c.dateRangeLabel}</span>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-white">{c.title}</h3>
                    <p className="mt-1 text-xs text-slate-400">{c.description}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={c.joined ? "outline" : "primary"}
                    onClick={() => void toggleChallengeJoin(c.id)}
                  >
                    {c.joined ? "Joined ✓ (Leave)" : "Join Challenge"}
                  </Button>
                </div>

                <div className="mt-4">
                  <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-400">
                    <span>
                      Target: <strong className="text-slate-200">{c.targetLabel}</strong> •{" "}
                      {c.userProgressLabel}
                    </span>
                    <span className="tabular-nums">{c.participantsCount} squadmates enrolled</span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                    <div
                      className="h-full rounded-full bg-consistency"
                      style={{ width: `${c.progressPct}%` }}
                    />
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      ) : null}

      {/* SUB-TAB 3: MEMBERS ROSTER */}
      {subTab === "MEMBERS" ? (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-consistency-bright" />
              <h2 className="text-base font-bold text-white">
                Squad Roster ({activeSquad.members.length}/{activeSquad.maxMembers})
              </h2>
            </div>
            <Badge tone="neutral">Owner • Admin • Member</Badge>
          </div>

          <div className="space-y-2">
            {activeSquad.members.map((m) => {
              const memberLevel =
                m.level ?? computeLevelProgress(m.allTimeXp, scoringRules).level;
              return (
                <div
                  key={m.userId}
                  className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-xl border border-white/[0.08] bg-canvas px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas-subtle text-xs font-bold text-white">
                      {m.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-white">
                        <span className="truncate">{m.name}</span>
                        <RoleCaseBadge role={m.role} scope="SQUAD" />
                        <AthleteRankBadge
                          level={memberLevel}
                          showLevel={false}
                          className="hidden sm:inline-flex"
                        />
                      </div>
                      <div className="truncate text-xs text-slate-400 tabular-nums">
                        @{m.username} • Goal: {m.activeDaysThisWeek}/{m.weeklyTargetDays}d/wk
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <ConsistencyCaseBadge
                      activeDays={m.activeDaysThisWeek}
                      targetDays={m.weeklyTargetDays}
                      streakWeeks={m.targetStreakWeeks}
                    />
                    <Badge tone="xp" className="hidden sm:inline-flex">
                      {m.weeklyXp} XP
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {/* Create New Squad Modal */}
      {newSquadOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-squad-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewSquadOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={(e) => void handleCreateSquad(e)}
            className="w-full max-w-md space-y-4 rounded-2xl border border-white/10 bg-canvas-elevated p-5"
          >
            <div className="flex items-center justify-between">
              <h3 id="create-squad-modal-title" className="text-base font-bold text-white">
                Create a New Squad
              </h3>
              <button
                type="button"
                aria-label="Close create squad modal"
                onClick={() => setNewSquadOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-300">Squad Name</label>
              <Input
                type="text"
                required
                placeholder="e.g. Office Consistency Crew"
                value={squadName}
                onChange={(e) => setSquadName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-300">Description</label>
              <textarea
                rows={2}
                placeholder="What brings your group together?"
                value={squadDesc}
                onChange={(e) => setSquadDesc(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-canvas px-3.5 py-2.5 text-xs text-white focus:border-consistency focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-300">Privacy</label>
              <Select
                value={squadPrivacy}
                onChange={(e) =>
                  setSquadPrivacy(
                    e.target.value as "PRIVATE" | "INVITE_ONLY" | "PUBLIC_COMMUNITY"
                  )
                }
                className="w-full bg-canvas"
              >
                <option value="INVITE_ONLY">Invite Only (4–15 Friends Default)</option>
                <option value="PRIVATE">Strictly Private</option>
                <option value="PUBLIC_COMMUNITY">Fitness Community / Club</option>
              </Select>
            </div>
            <Button type="submit" variant="primary" className="w-full">
              <Shield className="h-4 w-4" />
              <span>Create Squad &amp; Generate Link</span>
            </Button>
          </form>
        </div>
      ) : null}

      {/* Create Challenge Modal */}
      {newChallengeOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-challenge-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewChallengeOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={(e) => void handleCreateChallenge(e)}
            className="w-full max-w-md space-y-4 rounded-2xl border border-white/10 bg-canvas-elevated p-5"
          >
            <div className="flex items-center justify-between">
              <h3 id="create-challenge-modal-title" className="text-base font-bold text-white">
                Create Private Squad Challenge
              </h3>
              <button
                type="button"
                aria-label="Close create challenge modal"
                onClick={() => setNewChallengeOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-300">Challenge Name</label>
              <Input
                type="text"
                required
                placeholder="e.g. 7-Day No-Excuse Movement Pact"
                value={chalTitle}
                onChange={(e) => setChalTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-300">Challenge Type</label>
              <Select
                value={chalType}
                onChange={(e) => setChalType(e.target.value)}
                className="w-full bg-canvas"
              >
                <option value="WEEKLY_CONSISTENCY">Weekly Consistency Challenge</option>
                <option value="MONTHLY_CONSISTENCY">Monthly Consistency Challenge</option>
                <option value="RUNNING_DISTANCE">Running Distance Challenge</option>
                <option value="WALKING_DISTANCE">Walking Challenge</option>
                <option value="GYM_CONSISTENCY">Gym Consistency Challenge</option>
                <option value="PERSONAL_IMPROVEMENT">Personal Improvement Challenge</option>
              </Select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-300">Target Goal</label>
              <Input
                type="text"
                value={chalTarget}
                onChange={(e) => setChalTarget(e.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary" className="w-full">
              Launch Squad Challenge
            </Button>
          </form>
        </div>
      ) : null}

      <ActivityDetailModal
        activity={selectedActivity}
        onClose={() => setSelectedActivityId(null)}
        onShare={(t) => {
          setSelectedActivityId(null);
          setShareHeadline(t);
          setShareOpen(true);
        }}
      />

      <ShareCardModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        headlineActivityTitle={shareHeadline}
      />
    </ResponsiveAppShell>
  );
}
