"use client";

import React, { useCallback, useEffect, useState } from "react";
import { computeLevelProgress } from "@fitduel/shared";
import { Search, UserCheck, UserX } from "lucide-react";
import {
  AccountStatusBadge,
  AthleteRankBadge,
  Badge,
  Button,
  Card,
  ConsistencyCaseBadge,
  ErrorState,
  Input,
  RoleCaseBadge,
  Select,
  Skeleton,
  SuccessBanner
} from "@fitduel/ui";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminFetch, type AdminRole } from "@/lib/adminApi";

interface ManagedUser {
  id: string;
  email: string;
  username: string;
  fullName: string;
  accountStatus: "ACTIVE" | "SUSPENDED" | "PENDING_DELETION";
  adminRole: AdminRole | null;
  adminActive: boolean;
  weeklyTargetDays: number;
  activeDaysThisWeek: number;
  lifetimeXp: number;
}

export default function AdminUsersPage() {
  const { admin } = useAdminAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [query, setQuery] = useState("");
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<{ users: ManagedUser[] }>("/users");
      setUsers(res.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleToggleStatus(target: ManagedUser) {
    setError(null);
    const nextStatus = target.accountStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      await adminFetch(`/users/${target.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          accountStatus: nextStatus,
          reason: `${nextStatus === "SUSPENDED" ? "Suspended" : "Restored"} via Admin Users Console`
        })
      });
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, accountStatus: nextStatus } : u))
      );
      setBanner(`User @${target.username} marked ${nextStatus} and logged to AuditLog.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update user status");
    }
  }

  async function handleRoleChange(target: ManagedUser, nextVal: string) {
    setError(null);
    const nextRole = nextVal === "NONE" ? null : (nextVal as AdminRole);
    try {
      await adminFetch(`/users/${target.id}/admin-role`, {
        method: "PATCH",
        body: JSON.stringify({
          adminRole: nextRole,
          reason: `Updated RBAC role for @${target.username} to ${nextRole ?? "ATHLETE"}`
        })
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === target.id ? { ...u, adminRole: nextRole, adminActive: nextRole !== null } : u
        )
      );
      setBanner(
        `Updated RBAC role for @${target.username} to ${nextRole ?? "Standard Athlete"}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update RBAC role");
    }
  }

  const filtered = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  return (
    <AdminShell>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="improve">User &amp; Staff Governance</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Users &amp; RBAC Directory ({users.length})
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Suspend abusive accounts (immediately revoking active refresh tokens) or assign staff RBAC roles.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <Input
            type="search"
            placeholder="Search name, @handle, or email..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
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
        <div className="space-y-2.5">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((u) => {
            const isSelf = u.id === admin?.id;
            return (
              <Card key={u.id} className="p-4">
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{u.fullName}</span>
                      <span className="text-xs text-slate-400">@{u.username}</span>
                      <AthleteRankBadge level={computeLevelProgress(u.lifetimeXp).level} />
                      <ConsistencyCaseBadge
                        activeDays={u.activeDaysThisWeek}
                        targetDays={u.weeklyTargetDays}
                      />
                      <AccountStatusBadge status={u.accountStatus} />
                      {u.adminRole ? <RoleCaseBadge role={u.adminRole} scope="STAFF" /> : null}
                    </div>
                    <div className="mt-1 text-xs text-slate-400 tabular-nums">
                      {u.email} • Consistency: {u.activeDaysThisWeek}/{u.weeklyTargetDays}d •{" "}
                      {u.lifetimeXp} XP
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {admin?.adminRole === "SUPER_ADMIN" ? (
                      <Select
                        controlSize="sm"
                        aria-label={`RBAC role for ${u.username}`}
                        disabled={isSelf}
                        value={u.adminRole ?? "NONE"}
                        onChange={(e) => void handleRoleChange(u, e.target.value)}
                      >
                        <option value="NONE">Athlete (No Admin)</option>
                        <option value="MODERATOR">MODERATOR</option>
                        <option value="ADMIN">ADMIN</option>
                        <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      </Select>
                    ) : null}

                    <Button
                      size="sm"
                      variant={u.accountStatus === "ACTIVE" ? "danger" : "primary"}
                      disabled={isSelf}
                      onClick={() => void handleToggleStatus(u)}
                    >
                      {u.accountStatus === "ACTIVE" ? (
                        <>
                          <UserX className="h-3.5 w-3.5" />
                          <span>Suspend</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
