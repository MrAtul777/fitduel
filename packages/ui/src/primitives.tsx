"use client";

import React from "react";
import { AlertCircle, CheckCircle2, ChevronDown, Inbox, Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ControlSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ControlSize;
  isLoading?: boolean;
  loadingLabel?: string;
}

const SIZE_CLASSES: Record<ControlSize, string> = {
  sm: "h-8 px-3 text-xs rounded-lg",
  md: "h-10 px-4 text-xs sm:text-sm rounded-xl",
  lg: "h-11 px-5 text-sm rounded-xl"
};

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  loadingLabel,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold leading-none transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-consistency disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:shrink-0";

  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-consistency text-slate-950 shadow-[0_1px_0_rgba(255,255,255,0.2)_inset] hover:bg-consistency-bright",
    secondary:
      "bg-xp text-slate-950 shadow-[0_1px_0_rgba(255,255,255,0.2)_inset] hover:bg-xp-bright",
    outline:
      "border border-white/10 bg-canvas-elevated text-slate-100 hover:border-white/20 hover:bg-canvas-subtle",
    ghost: "text-slate-300 hover:bg-canvas-subtle hover:text-white",
    danger: "bg-rose-600 text-white hover:bg-rose-500"
  };

  return (
    <button
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={`${base} ${SIZE_CLASSES[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {isLoading && loadingLabel ? loadingLabel : children}
    </button>
  );
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  controlSize?: ControlSize;
}

export function Input({ controlSize = "md", className = "", ...props }: InputProps) {
  const sizeMap: Record<ControlSize, string> = {
    sm: "h-8 px-2.5 text-xs rounded-lg",
    md: "h-10 px-3.5 text-sm rounded-xl",
    lg: "h-11 px-4 text-sm rounded-xl"
  };
  return (
    <input
      className={`w-full border border-white/10 bg-canvas text-white placeholder-slate-500 transition focus:border-consistency focus:outline-none focus:ring-1 focus:ring-consistency ${sizeMap[controlSize]} ${className}`}
      {...props}
    />
  );
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  controlSize?: ControlSize;
}

export function Select({ controlSize = "md", className = "", children, ...props }: SelectProps) {
  const sizeMap: Record<ControlSize, string> = {
    sm: "h-8 pl-2.5 pr-8 text-xs rounded-lg",
    md: "h-10 pl-3.5 pr-9 text-xs sm:text-sm rounded-xl",
    lg: "h-11 pl-4 pr-10 text-sm rounded-xl"
  };
  return (
    <div className="relative inline-flex items-center">
      <select
        style={{ WebkitAppearance: "none", MozAppearance: "none", appearance: "none" }}
        className={`custom-select w-full appearance-none border border-white/10 bg-canvas-elevated font-semibold text-white transition hover:border-white/20 focus:border-consistency focus:outline-none focus:ring-1 focus:ring-consistency ${sizeMap[controlSize]} ${className}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 h-4 w-4 text-slate-400"
      />
    </div>
  );
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  className = ""
}: {
  options: Array<{ value: T; label: string; icon?: React.ReactNode }>;
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-canvas-elevated p-1 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold leading-none transition [&_svg]:shrink-0 ${
              active
                ? "bg-consistency text-slate-950 shadow-sm"
                : "text-slate-300 hover:bg-canvas-subtle hover:text-white"
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Card({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-white/[0.08] bg-canvas-elevated p-5 shadow-[0_1px_0_rgba(255,255,255,0.03)_inset] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export type BadgeTone =
  | "consistency"
  | "xp"
  | "improve"
  | "neutral"
  | "danger"
  | "gold"
  | "silver"
  | "bronze"
  | "platinum"
  | "diamond"
  | "info"
  | "warning";

export function Badge({
  tone = "consistency",
  className = "",
  title,
  children
}: {
  tone?: BadgeTone;
  className?: string;
  title?: string;
  children: React.ReactNode;
}) {
  const tones: Record<BadgeTone, string> = {
    consistency: "bg-consistency-muted text-consistency-bright border-emerald-500/30",
    xp: "bg-xp-muted text-xp-bright border-orange-500/30",
    improve: "bg-improve-muted text-improve-bright border-violet-500/30",
    neutral: "bg-canvas-subtle text-slate-300 border-white/10",
    danger: "bg-rose-950/50 text-rose-300 border-rose-500/40",
    gold: "bg-amber-500/15 text-amber-200 border-amber-400/45 shadow-[0_0_12px_rgba(245,158,11,0.12)]",
    silver: "bg-slate-300/15 text-slate-100 border-slate-300/35",
    bronze: "bg-orange-800/25 text-orange-200 border-orange-400/35",
    platinum: "bg-cyan-500/15 text-cyan-200 border-cyan-400/35",
    diamond:
      "bg-fuchsia-500/15 text-fuchsia-200 border-fuchsia-400/45 shadow-[0_0_12px_rgba(217,70,239,0.14)]",
    info: "bg-sky-500/15 text-sky-300 border-sky-400/35",
    warning: "bg-amber-950/60 text-amber-300 border-amber-500/40"
  };

  return (
    <span
      title={title}
      className={`inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold leading-none tabular-nums [&_svg]:shrink-0 ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function ConsistencyRing({
  activeDays,
  targetDays,
  size = 112
}: {
  activeDays: number;
  targetDays: number;
  size?: number;
}) {
  const safeTarget = Math.max(targetDays, 1);
  const ratio = Math.min(activeDays / safeTarget, 1);
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#1A2333"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#10B981"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-extrabold leading-none text-white tabular-nums">
          {activeDays}/{safeTarget}
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Days
        </span>
      </div>
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-canvas-subtle ${className}`} />;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-canvas-elevated/60 px-6 py-10 text-center">
      <Inbox className="mb-3 h-9 w-9 text-slate-400" aria-hidden="true" />
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-400">{description}</p>
      {actionLabel && onAction ? (
        <Button variant="primary" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-950/20 px-6 py-8 text-center"
    >
      <AlertCircle className="mb-2 h-8 w-8 text-rose-400" aria-hidden="true" />
      <h3 className="text-base font-semibold text-rose-200">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-rose-300/90">{message}</p>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry} className="mt-4">
          Try Again
        </Button>
      ) : null}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-consistency-muted px-4 py-3 text-xs sm:text-sm font-medium text-consistency-bright"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
