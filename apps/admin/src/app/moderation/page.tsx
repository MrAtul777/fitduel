"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  ModerationStatusBadge,
  RiskCaseBadge,
  SegmentedTabs,
  Skeleton,
  SuccessBanner
} from "@fitduel/ui";
import { AdminShell } from "@/components/AdminShell";
import { adminFetch } from "@/lib/adminApi";

interface ModerationFlag {
  id: string;
  activityId: string | null;
  userId: string;
  username: string;
  activityTitle: string;
  category: string;
  reason: string;
  riskScore: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  resolvedByEmail: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export default function AdminModerationPage() {
  const [flags, setFlags] = useState<ModerationFlag[]>([]);
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "RESOLVED">("ALL");
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<{ flags: ModerationFlag[] }>("/moderation");
      setFlags(res.flags);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load moderation queue");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleResolve(flagId: string, decision: "APPROVED" | "REJECTED") {
    setError(null);
    const reason =
      notesById[flagId]?.trim() ||
      (decision === "APPROVED"
        ? "Verified legitimate effort; released held XP"
        : "Confirmed impossible metric anomaly; XP rejected");
    try {
      const res = await adminFetch<{ flag: ModerationFlag }>(`/moderation/${flagId}/resolve`, {
        method: "POST",
        body: JSON.stringify({ decision, reason })
      });
      setFlags((prev) => prev.map((f) => (f.id === flagId ? res.flag : f)));
      setBanner(`Flag ${flagId} marked ${decision} and recorded in immutable AuditLog.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resolve moderation item");
    }
  }

  const visible = flags.filter((f) => {
    if (filter === "PENDING") return f.status === "PENDING";
    if (filter === "RESOLVED") return f.status !== "PENDING";
    return true;
  });

  return (
    <AdminShell>
      <header className="mb-5">
        <Badge tone="xp">Anti-Cheat &amp; Fair Play</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Suspicious Activity Moderation Queue
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Approving releases held XP into the athlete&apos;s daily bucket; rejecting permanently reverses XP.
        </p>
      </header>

      {banner ? (
        <div className="mb-4">
          <SuccessBanner message={banner} />
        </div>
      ) : null}

      {error ? (
        <div className="mb-4">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      ) : null}

      <SegmentedTabs
        className="mb-5"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "ALL", label: `All Flags (${flags.length})` },
          {
            value: "PENDING",
            label: `Pending (${flags.filter((f) => f.status === "PENDING").length})`
          },
          {
            value: "RESOLVED",
            label: `Resolved (${flags.filter((f) => f.status !== "PENDING").length})`
          }
        ]}
      />

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          title="No flags in this queue"
          description="All suspicious workout anomalies have been reviewed."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <Card key={item.id}>
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                    <span className="text-sm font-bold text-white">{item.activityTitle}</span>
                    <RiskCaseBadge riskScore={item.riskScore} />
                    <ModerationStatusBadge status={item.status} />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">
                    Athlete: <strong className="text-slate-200">@{item.username}</strong> •{" "}
                    {item.reason}
                  </p>
                  {item.resolvedByEmail ? (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Resolved by {item.resolvedByEmail}: &ldquo;{item.resolutionNotes}&rdquo;
                    </p>
                  ) : null}
                </div>

                {item.status === "PENDING" ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      controlSize="sm"
                      type="text"
                      placeholder="Audit note (optional)..."
                      value={notesById[item.id] ?? ""}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="sm:w-52"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => void handleResolve(item.id, "APPROVED")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => void handleResolve(item.id, "REJECTED")}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject XP</span>
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
