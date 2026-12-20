"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, Sparkles } from "lucide-react";
import { Badge, Button, Card, Input } from "@fitduel/ui";
import { usePreviewStore } from "@/context/PreviewStoreContext";

export default function LoginPage() {
  const router = useRouter();
  const { login, demoLogin } = usePreviewStore();
  const [email, setEmail] = useState("aarav@fitduel.app");
  const [password, setPassword] = useState("fitduel-consistency");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function resolveDestination(): string {
    if (typeof window !== "undefined") {
      const next = new URLSearchParams(window.location.search).get("next");
      if (next && next.startsWith("/")) return next;
    }
    return "/";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.push(resolveDestination());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid email or password");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemo() {
    setError(null);
    setSubmitting(true);
    try {
      await demoLogin();
      router.push(resolveDestination());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign into demo account");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-canvas px-4 py-8 text-slate-100">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/welcome" className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-consistency text-sm font-black text-slate-950">
            FD
          </span>
          <span className="text-lg font-bold tracking-tight text-white">FitDuel</span>
        </Link>
        <Link
          href="/register"
          className="text-xs font-semibold text-consistency-bright hover:underline"
        >
          New here? Create account →
        </Link>
      </header>

      <main className="mx-auto my-8 w-full max-w-md">
        <Card className="space-y-5 border-emerald-500/30 p-6">
          <div>
            <Badge tone="consistency">Athlete Sign In</Badge>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white">
              Sign in to FitDuel
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Continue tracking workouts and building weekly consistency with your squad.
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
              <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <Input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-300"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-consistency-bright hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <Input
                  id="login-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={submitting}
              className="w-full"
            >
              <span>Sign In to Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="border-t border-white/[0.08] pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              className="w-full"
              onClick={() => void handleDemo()}
            >
              <Sparkles className="h-4 w-4 text-xp-bright" />
              <span>Instant Demo Sign-In (Aarav Sharma)</span>
            </Button>
          </div>
        </Card>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-slate-500">
        Showing Up Beats Showing Off • Privacy-first social fitness
      </footer>
    </div>
  );
}
