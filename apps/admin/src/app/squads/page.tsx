"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, ErrorState, Skeleton, SuccessBanner } from "@fitduel/ui";
import { AdminShell } from "@/components/AdminShell";
import { adminFetch } from "@/lib/adminApi";

interface ManagedSquad {
  id: string;
  name: string;
  description: string;
  privacy: string;
  status: "ACTIVE" | "SUSPENDED" | "ARCHIVED";
  inviteToken: string;
  membersCount: number;
  maxMembers: number;
}

export default function AdminSquadsPage() {
  const [squads, setSquads] = useState<ManagedSquad[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<{ squads: ManagedSquad[] }>("/squads");
      setSquads(res.squads);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load squads");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleToggleSquad(sq: ManagedSquad) {
    const nextStatus = sq.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      await adminFetch(`/squads/${sq.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          reason: `Squad ${nextStatus.toLowerCase()} by admin governance`
        })
      });
      setSquads((prev) =>
        prev.map((item) => (item.id === sq.id ? { ...item, status: nextStatus } : item))
      );
      setBanner(`Squad "${sq.name}" marked ${nextStatus} and logged to AuditLog.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update squad status");
    }
  }

  return (
    <AdminShell>
      <header className="mb-5">
        <Badge tone="consistency">Community &amp; Friend Groups</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Squad Governance ({squads.length})
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Review active friend squads, invite tokens, and community safety status.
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

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <div className="space-y-3">
          {squads.map((sq) => (
            <Card key={sq.id}>
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-white">{sq.name}</h2>
                    <Badge tone={sq.status === "ACTIVE" ? "consistency" : "danger"}>
                      {sq.status}
                    </Badge>
                    <Badge tone="neutral">{sq.privacy.replace(/_/g, " ")}</Badge>
                    <Badge tone="xp">
                      {sq.membersCount}/{sq.maxMembers} members
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{sq.description}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Invite Token: <code>{sq.inviteToken}</code>
                  </p>
                </div>

                <Button
                  size="sm"
                  variant={sq.status === "ACTIVE" ? "danger" : "primary"}
                  onClick={() => void handleToggleSquad(sq)}
                >
                  {sq.status === "ACTIVE" ? "Suspend Squad" : "Restore Squad"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
