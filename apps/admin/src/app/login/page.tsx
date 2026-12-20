"use client";

import React, { useState } from "react";
import { Lock, Mail, ShieldCheck } from "lucide-react";
import { Badge, Button, Card, Input } from "@fitduel/ui";
import { useAdminAuth } from "@/context/AdminAuthContext";

export default function AdminLoginPage() {
  const { login } = useAdminAuth();
  const [email, setEmail] = useState("admin@fitduel.app");
  const [password, setPassword] = useState("FitDuelAdmin!2026");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to authenticate staff session");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10 text-slate-100">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-improve text-sm font-black text-white">
            FD
          </span>
          <div>
            <div className="text-lg font-bold leading-none text-white">FitDuel Admin Portal</div>
            <div className="mt-1 text-xs text-slate-400">
              Restricted Staff &amp; Moderation Access Only
            </div>
          </div>
        </div>

        <Card className="space-y-5 border-violet-500/30 p-6">
          <div>
            <Badge tone="improve">
              <ShieldCheck className="h-3 w-3" />
              <span>RBAC Protected Perimeter</span>
            </Badge>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white">
              Staff Sign In
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Standard athlete accounts cannot sign in here. Requires active{" "}
              <code>SUPER_ADMIN</code>, <code>ADMIN</code>, or <code>MODERATOR</code> role.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Staff Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <Input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  placeholder="admin@fitduel.app"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <Input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                  placeholder="••••••••••••"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={submitting}
              loadingLabel="Verifying RBAC Role..."
              className="w-full"
            >
              Authenticate to Admin Console
            </Button>
          </form>

          <div className="rounded-xl border border-white/[0.08] bg-canvas p-3 text-[11px] text-slate-400">
            Local bootstrap staff credentials: <code>admin@fitduel.app</code> /{" "}
            <code>FitDuelAdmin!2026</code>
          </div>
        </Card>
      </div>
    </div>
  );
}
