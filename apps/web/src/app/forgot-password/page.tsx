"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { Badge, Button, Card, Input, SuccessBanner } from "@fitduel/ui";
import { usePreviewStore } from "@/context/PreviewStoreContext";

export default function ForgotPasswordPage() {
  const { forgotPassword } = usePreviewStore();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleResetRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim().includes("@")) return;
    setSubmitting(true);
    try {
      const msg = await forgotPassword(email.trim());
      setMessage(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-canvas px-4 py-8 text-slate-100">
      <main className="mx-auto w-full max-w-md">
        <Card className="space-y-5 border-emerald-500/30 p-6">
          <div>
            <Badge tone="neutral">Account Recovery</Badge>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white">
              Reset your password
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Enter your registered email and we&apos;ll send a secure reset link.
            </p>
          </div>

          {message ? (
            <SuccessBanner message={message} />
          ) : (
            <form onSubmit={(e) => void handleResetRequest(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <Input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              <Button type="submit" variant="primary" isLoading={submitting} className="w-full">
                Send Password Reset Link
              </Button>
            </form>
          )}

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-consistency-bright hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </Card>
      </main>
    </div>
  );
}
