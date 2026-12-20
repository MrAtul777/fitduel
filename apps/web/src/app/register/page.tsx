"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Badge, Button, Card, Input } from "@fitduel/ui";
import { usePreviewStore } from "@/context/PreviewStoreContext";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = usePreviewStore();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanHandle = username
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");
    if (cleanName.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (cleanHandle.length < 3) {
      setError("Username must be at least 3 letters, numbers, or underscores.");
      return;
    }
    if (!email.trim().includes("@") || password.length < 8) {
      setError("Enter a valid email and a password of at least 8 characters.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await register({
        fullName: cleanName,
        username: cleanHandle,
        email: email.trim(),
        password
      });
      router.push("/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not register account");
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
          href="/login"
          className="text-xs font-semibold text-consistency-bright hover:underline"
        >
          Already have an account? Sign in →
        </Link>
      </header>

      <main className="mx-auto my-8 w-full max-w-md">
        <Card className="space-y-5 border-emerald-500/30 p-6">
          <div>
            <Badge tone="consistency">Step 1 of 2 • Account Setup</Badge>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white">
              Create your FitDuel account
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Compete fairly on weekly consistency and personal growth across 11 sports.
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

          <form onSubmit={(e) => void handleRegister(e)} className="space-y-3.5">
            <div>
              <label htmlFor="reg-name" className="mb-1.5 block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <Input
                id="reg-name"
                type="text"
                required
                placeholder="e.g. Ananya Iyer"
                value={fullName}
                onChange={(e) => {
                  const val = e.target.value;
                  setFullName(val);
                  if (!username) {
                    setUsername(
                      val
                        .trim()
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "_")
                        .replace(/^_|_$/g, "")
                    );
                  }
                }}
              />
            </div>

            <div>
              <label
                htmlFor="reg-username"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Username
              </label>
              <Input
                id="reg-username"
                type="text"
                required
                placeholder="ananya_moves"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <Input
                id="reg-email"
                type="email"
                required
                placeholder="ananya@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Password (8+ characters)
              </label>
              <Input
                id="reg-password"
                type="password"
                required
                minLength={8}
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-canvas p-3 text-[11px] text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-consistency-bright" />
              <span>Body weight &amp; exact GPS coordinates are hidden by default.</span>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={submitting}
              className="w-full"
            >
              <span>Continue to Personal Target</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-slate-500">
        Free to use • Built for sustainable fitness habits
      </footer>
    </div>
  );
}
