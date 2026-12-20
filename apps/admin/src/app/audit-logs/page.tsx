"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  Skeleton,
  SuccessBanner
} from "@fitduel/ui";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminFetch } from "@/lib/adminApi";

interface AuditEntry {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeState: unknown;
  afterState: unknown;
  ipAddress: string;
  reason: string;
  createdAt: string;
}

interface PlatformSettings {
  maintenanceMode: boolean;
  allowPublicRegistration: boolean;
  announcementBanner: string;
  suspiciousActivityHoldThreshold: number;
}

export default function AdminAuditAndConfigPage() {
  const { admin } = useAdminAuth();
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [bannerText, setBannerText] = useState("");
  const [holdThreshold, setHoldThreshold] = useState(75);
  const [allowReg, setAllowReg] = useState(true);
  const [maintMode, setMaintMode] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const canEditConfig = admin?.adminRole === "SUPER_ADMIN" || admin?.adminRole === "ADMIN";

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const logsRes = await adminFetch<{ auditLogs: AuditEntry[] }>("/audit-logs");
      setLogs(logsRes.auditLogs);
      if (canEditConfig) {
        const cfgRes = await adminFetch<{ settings: PlatformSettings }>("/config");
        setSettings(cfgRes.settings);
        setBannerText(cfgRes.settings.announcementBanner);
        setHoldThreshold(cfgRes.settings.suspiciousActivityHoldThreshold);
        setAllowReg(cfgRes.settings.allowPublicRegistration);
        setMaintMode(cfgRes.settings.maintenanceMode);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load audit trail");
    } finally {
      setLoading(false);
    }
  }, [canEditConfig]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminFetch<{ settings: PlatformSettings }>("/config", {
        method: "PATCH",
        body: JSON.stringify({
          announcementBanner: bannerText,
          suspiciousActivityHoldThreshold: holdThreshold,
          allowPublicRegistration: allowReg,
          maintenanceMode: maintMode,
          reason: "Updated global platform operational toggles via Admin Portal"
        })
      });
      setSettings(res.settings);
      setFeedback("Saved runtime PlatformConfig and recorded AuditLog entry.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save platform settings");
    }
  }

  return (
    <AdminShell>
      <header className="mb-5">
        <Badge tone="improve">Governance &amp; Compliance</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Immutable Audit Trail &amp; Platform Settings
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Every administrative login, moderation decision, role grant, and scoring rule change is permanently logged.
        </p>
      </header>

      {feedback ? (
        <div className="mb-4">
          <SuccessBanner message={feedback} />
        </div>
      ) : null}

      {error ? (
        <div className="mb-4">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      ) : null}

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="space-y-6">
          {canEditConfig && settings ? (
            <Card>
              <form onSubmit={(e) => void handleSaveSettings(e)} className="space-y-4">
                <h2 className="text-base font-bold text-white">Runtime Platform Controls</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Global Athlete Announcement Banner (shown in User App)
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g. December Squad Relay closes Sunday at midnight!"
                      value={bannerText}
                      onChange={(e) => setBannerText(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Anti-Cheat Risk Hold Threshold (20–100)
                    </label>
                    <Input
                      type="number"
                      min={20}
                      max={100}
                      value={holdThreshold}
                      onChange={(e) => setHoldThreshold(Number(e.target.value))}
                      className="tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex h-11 items-center justify-between rounded-xl border border-white/[0.08] bg-canvas px-3.5 text-xs">
                    <span>Allow public athlete registrations</span>
                    <input
                      type="checkbox"
                      checked={allowReg}
                      onChange={(e) => setAllowReg(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                  </label>
                  <label className="flex h-11 items-center justify-between rounded-xl border border-white/[0.08] bg-canvas px-3.5 text-xs">
                    <span>Enable platform maintenance banner</span>
                    <input
                      type="checkbox"
                      checked={maintMode}
                      onChange={(e) => setMaintMode(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                  </label>
                </div>

                <Button type="submit" variant="primary" size="md">
                  Save Platform Controls
                </Button>
              </form>
            </Card>
          ) : null}

          <Card className="space-y-3">
            <h2 className="text-base font-bold text-white">
              Immutable AuditLog Entries ({logs.length})
            </h2>
            {logs.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-white/[0.08] bg-canvas p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="improve">{entry.action}</Badge>
                    <strong className="text-white">
                      {entry.entityType} • {entry.entityId}
                    </strong>
                  </div>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {new Date(entry.createdAt).toLocaleString()} • IP {entry.ipAddress}
                  </span>
                </div>
                <p className="mt-1.5 text-slate-300">
                  Actor: <strong>{entry.actorEmail}</strong> ({entry.actorRole}) — {entry.reason}
                </p>
                {entry.afterState ? (
                  <pre className="mt-2 overflow-x-auto rounded-lg bg-canvas-elevated p-2 text-[11px] text-slate-400">
                    {JSON.stringify(
                      { before: entry.beforeState, after: entry.afterState },
                      null,
                      2
                    )}
                  </pre>
                ) : null}
              </div>
            ))}
          </Card>
        </div>
      )}
    </AdminShell>
  );
}
