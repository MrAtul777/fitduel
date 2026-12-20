"use client";

import React, { useId } from "react";
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Crown,
  Dumbbell,
  Flame,
  Gem,
  Lock,
  Medal,
  Moon,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  XCircle,
  Zap
} from "lucide-react";
import { Badge, type BadgeTone } from "./primitives";

export type UIBadgeRankTier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM" | "DIAMOND";
export type UIAthleteLeagueTier = "ROOKIE" | UIBadgeRankTier;
export type UIBadgeCaseCategory =
  | "RANK"
  | "CONSISTENCY"
  | "IMPROVEMENT"
  | "ACTIVITY"
  | "VERIFICATION"
  | "SOCIAL";

export type UIVerificationCaseStatus =
  | "API_VERIFIED"
  | "SCREENSHOT_CONFIRMED"
  | "MANUAL_ATTESTED"
  | "FLAGGED_PENDING_REVIEW"
  | "REJECTED";

export type UIRoleCase = "OWNER" | "ADMIN" | "MEMBER" | "SUPER_ADMIN" | "MODERATOR";

const RANK_TIER_TONE: Record<UIAthleteLeagueTier, BadgeTone> = {
  ROOKIE: "neutral",
  BRONZE: "bronze",
  SILVER: "silver",
  GOLD: "gold",
  PLATINUM: "platinum",
  DIAMOND: "diamond"
};

const RANK_TIER_LABELS: Record<
  UIAthleteLeagueTier,
  { short: string; full: string; rarity: string; stars: number }
> = {
  ROOKIE: { short: "Rookie", full: "Rookie Starter", rarity: "STARTER", stars: 0 },
  BRONZE: { short: "Bronze", full: "Bronze Contender", rarity: "COMMON", stars: 1 },
  SILVER: { short: "Silver", full: "Silver Vanguard", rarity: "RARE", stars: 2 },
  GOLD: { short: "Gold", full: "Gold Pacesetter", rarity: "EPIC", stars: 3 },
  PLATINUM: { short: "Platinum", full: "Platinum Apex", rarity: "LEGENDARY", stars: 4 },
  DIAMOND: { short: "Diamond", full: "Diamond Legend", rarity: "MYTHIC", stars: 5 }
};

interface CrestPalette {
  rimLight: string;
  rimDark: string;
  bodyTop: string;
  bodyBottom: string;
  core: string;
  wing: string;
  glow: string;
  text: string;
  crown: string;
  barGradient: string;
  cardBorder: string;
  rarityText: string;
}

const CREST_PALETTES: Record<UIAthleteLeagueTier, CrestPalette> = {
  ROOKIE: {
    rimLight: "#94A3B8",
    rimDark: "#334155",
    bodyTop: "#1E293B",
    bodyBottom: "#0F172A",
    core: "#475569",
    wing: "#64748B",
    glow: "rgba(148,163,184,0.2)",
    text: "#E2E8F0",
    crown: "#94A3B8",
    barGradient: "from-slate-500 to-slate-300",
    cardBorder: "border-slate-500/35 bg-gradient-to-b from-slate-800/40 via-canvas-elevated to-canvas",
    rarityText: "text-slate-300"
  },
  BRONZE: {
    rimLight: "#FDBA74",
    rimDark: "#7C2D12",
    bodyTop: "#431407",
    bodyBottom: "#1C0A05",
    core: "#EA580C",
    wing: "#C2410C",
    glow: "rgba(234,88,12,0.32)",
    text: "#FFEDD5",
    crown: "#FB923C",
    barGradient: "from-orange-600 via-amber-500 to-orange-300",
    cardBorder:
      "border-orange-500/40 bg-gradient-to-b from-orange-950/35 via-canvas-elevated to-canvas shadow-[0_0_20px_rgba(234,88,12,0.1)]",
    rarityText: "text-orange-300"
  },
  SILVER: {
    rimLight: "#F8FAFC",
    rimDark: "#475569",
    bodyTop: "#334155",
    bodyBottom: "#0F172A",
    core: "#94A3B8",
    wing: "#CBD5E1",
    glow: "rgba(203,213,225,0.32)",
    text: "#F8FAFC",
    crown: "#E2E8F0",
    barGradient: "from-slate-400 via-slate-200 to-white",
    cardBorder:
      "border-slate-300/45 bg-gradient-to-b from-slate-700/35 via-canvas-elevated to-canvas shadow-[0_0_22px_rgba(203,213,225,0.1)]",
    rarityText: "text-slate-200"
  },
  GOLD: {
    rimLight: "#FEF08A",
    rimDark: "#92400E",
    bodyTop: "#451A03",
    bodyBottom: "#180B02",
    core: "#F59E0B",
    wing: "#FBBF24",
    glow: "rgba(245,158,11,0.42)",
    text: "#FEF9C3",
    crown: "#FDE047",
    barGradient: "from-amber-600 via-yellow-400 to-amber-200",
    cardBorder:
      "border-amber-400/55 bg-gradient-to-b from-amber-950/40 via-canvas-elevated to-canvas shadow-[0_0_26px_rgba(245,158,11,0.16)]",
    rarityText: "text-amber-300"
  },
  PLATINUM: {
    rimLight: "#A5F3FC",
    rimDark: "#0E7490",
    bodyTop: "#083344",
    bodyBottom: "#061520",
    core: "#06B6D4",
    wing: "#22D3EE",
    glow: "rgba(34,211,238,0.42)",
    text: "#ECFEFF",
    crown: "#67E8F9",
    barGradient: "from-cyan-600 via-sky-400 to-cyan-200",
    cardBorder:
      "border-cyan-400/55 bg-gradient-to-b from-cyan-950/40 via-canvas-elevated to-canvas shadow-[0_0_28px_rgba(34,211,238,0.16)]",
    rarityText: "text-cyan-300"
  },
  DIAMOND: {
    rimLight: "#F5D0FE",
    rimDark: "#701A75",
    bodyTop: "#3B0764",
    bodyBottom: "#120424",
    core: "#E879F9",
    wing: "#38BDF8",
    glow: "rgba(217,70,239,0.5)",
    text: "#FDF4FF",
    crown: "#FDE047",
    barGradient: "from-fuchsia-500 via-purple-400 to-cyan-300",
    cardBorder:
      "border-fuchsia-400/60 bg-gradient-to-b from-fuchsia-950/45 via-canvas-elevated to-canvas shadow-[0_0_32px_rgba(217,70,239,0.2)]",
    rarityText: "text-fuchsia-300"
  }
};

export function getAthleteTierFromLevel(level: number): UIAthleteLeagueTier {
  const safe = Math.max(1, Math.floor(level));
  if (safe >= 17) return "DIAMOND";
  if (safe >= 12) return "PLATINUM";
  if (safe >= 8) return "GOLD";
  if (safe >= 5) return "SILVER";
  if (safe >= 3) return "BRONZE";
  return "ROOKIE";
}

function renderLeagueTierIcon(tier: UIAthleteLeagueTier, className = "h-3.5 w-3.5") {
  switch (tier) {
    case "DIAMOND":
      return <Gem className={className} aria-hidden="true" />;
    case "PLATINUM":
      return <Crown className={className} aria-hidden="true" />;
    case "GOLD":
      return <Trophy className={className} aria-hidden="true" />;
    case "SILVER":
      return <Medal className={className} aria-hidden="true" />;
    case "BRONZE":
      return <Award className={className} aria-hidden="true" />;
    case "ROOKIE":
    default:
      return <Shield className={className} aria-hidden="true" />;
  }
}

const CREST_SIZE_MAP = {
  sm: "h-11 w-11",
  md: "h-16 w-16",
  lg: "h-24 w-24",
  xl: "h-28 w-28"
} as const;

/**
 * GAME-STYLE SVG LEVEL & LEAGUE CREST
 * Renders winged metallic shields, beveled rims, crowns, core glow, star pips, and engraved level number.
 */
export function GameRankCrest({
  level,
  tierOverride,
  size = "md",
  locked = false,
  animated = false,
  showLevel = true,
  className = ""
}: {
  level: number;
  tierOverride?: UIAthleteLeagueTier;
  size?: keyof typeof CREST_SIZE_MAP;
  locked?: boolean;
  animated?: boolean;
  showLevel?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const safeLevel = Math.max(1, Math.floor(level));
  const tier = tierOverride ?? getAthleteTierFromLevel(safeLevel);
  const palette = CREST_PALETTES[tier];
  const starCount = RANK_TIER_LABELS[tier].stars;

  const hasSmallWings = tier === "SILVER" || tier === "BRONZE";
  const hasFullWings = tier === "GOLD" || tier === "PLATINUM" || tier === "DIAMOND";
  const hasCrown = tier === "GOLD" || tier === "PLATINUM" || tier === "DIAMOND";
  const isHex = tier === "PLATINUM";
  const isDiamond = tier === "DIAMOND";

  const rimGradId = `fd-rim-${uid}`;
  const bodyGradId = `fd-body-${uid}`;
  const wingGradId = `fd-wing-${uid}`;
  const auraGradId = `fd-aura-${uid}`;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${CREST_SIZE_MAP[size]} ${
        animated && !locked ? "fd-badge-float" : ""
      } ${locked ? "opacity-55 grayscale-[0.8]" : ""} ${className}`}
      title={
        locked
          ? `Locked: ${RANK_TIER_LABELS[tier].full} (Level ${safeLevel}+)`
          : `${RANK_TIER_LABELS[tier].full} • Level ${safeLevel}`
      }
    >
      {!locked && (tier === "GOLD" || tier === "PLATINUM" || tier === "DIAMOND") ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-full blur-xl ${
            animated ? "fd-badge-glow" : "opacity-60"
          }`}
          style={{ background: palette.glow }}
        />
      ) : null}

      <svg viewBox="0 0 120 120" className="relative h-full w-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]">
        <defs>
          <linearGradient id={rimGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.rimLight} />
            <stop offset="50%" stopColor={palette.core} />
            <stop offset="100%" stopColor={palette.rimDark} />
          </linearGradient>
          <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.bodyTop} />
            <stop offset="100%" stopColor={palette.bodyBottom} />
          </linearGradient>
          <linearGradient id={wingGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.rimLight} />
            <stop offset="65%" stopColor={palette.wing} />
            <stop offset="100%" stopColor={palette.rimDark} />
          </linearGradient>
          <radialGradient id={auraGradId} cx="50%" cy="42%" r="45%">
            <stop offset="0%" stopColor={palette.core} stopOpacity="0.45" />
            <stop offset="100%" stopColor={palette.bodyBottom} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Full soaring game wings for Gold / Platinum / Diamond */}
        {hasFullWings ? (
          <g fill={`url(#${wingGradId})`} stroke={palette.rimDark} strokeWidth="1.2">
            {/* Left wing */}
            <path d="M31 44 L8 31 L16 46 L4 47 L22 57 L13 61 L30 67 L33 52 Z" />
            {/* Right wing */}
            <path d="M89 44 L112 31 L104 46 L116 47 L98 57 L107 61 L90 67 L87 52 Z" />
          </g>
        ) : null}

        {/* Extra phoenix upper blades for Diamond */}
        {isDiamond ? (
          <g fill={palette.rimLight} opacity="0.85">
            <path d="M34 33 L15 17 L24 35 Z" />
            <path d="M86 33 L105 17 L96 35 Z" />
          </g>
        ) : null}

        {/* Subtle side chevrons for Bronze & Silver */}
        {hasSmallWings ? (
          <g fill={`url(#${wingGradId})`} opacity="0.9">
            <path d="M29 49 L14 43 L22 58 L30 60 Z" />
            <path d="M91 49 L106 43 L98 58 L90 60 Z" />
          </g>
        ) : null}

        {/* Top Crown / Spire */}
        {hasCrown ? (
          <path
            d="M42 25 L47 12 L55 20 L60 8 L65 20 L73 12 L78 25 Z"
            fill={palette.crown}
            stroke={palette.rimDark}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        ) : (
          <polygon points="60,12 67,22 53,22" fill={palette.rimLight} opacity="0.7" />
        )}

        {/* Primary Outer Shield / Hex / Diamond Frame */}
        {isDiamond ? (
          <>
            <polygon
              points="60,18 96,56 60,104 24,56"
              fill={`url(#${rimGradId})`}
              stroke={palette.rimLight}
              strokeWidth="1.5"
            />
            <polygon points="60,25 89,56 60,96 31,56" fill={`url(#${bodyGradId})`} />
            <polygon points="60,25 89,56 60,96 31,56" fill={`url(#${auraGradId})`} />
            {/* Facet lines */}
            <path d="M60 25 L60 96 M31 56 L89 56" stroke={palette.rimLight} strokeOpacity="0.22" strokeWidth="1" />
          </>
        ) : isHex ? (
          <>
            <polygon
              points="60,19 94,38 94,76 60,98 26,76 26,38"
              fill={`url(#${rimGradId})`}
              stroke={palette.rimLight}
              strokeWidth="1.4"
            />
            <polygon points="60,25 88,41 88,73 60,91 32,73 32,41" fill={`url(#${bodyGradId})`} />
            <polygon points="60,25 88,41 88,73 60,91 32,73 32,41" fill={`url(#${auraGradId})`} />
          </>
        ) : (
          <>
            <path
              d="M60 19 L91 30 L88 67 Q86 85 60 100 Q34 85 32 67 L29 30 Z"
              fill={`url(#${rimGradId})`}
              stroke={palette.rimLight}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M60 25 L85 34 L82.5 65.5 Q80.5 80.5 60 93 Q39.5 80.5 37.5 65.5 L35 34 Z"
              fill={`url(#${bodyGradId})`}
              stroke={palette.rimDark}
              strokeWidth="1"
            />
            <path
              d="M60 25 L85 34 L82.5 65.5 Q80.5 80.5 60 93 Q39.5 80.5 37.5 65.5 L35 34 Z"
              fill={`url(#${auraGradId})`}
            />
          </>
        )}

        {/* Inner diagonal glass highlight */}
        <path
          d="M38 35 L60 27 L60 54 L36 60 Z"
          fill="#FFFFFF"
          opacity="0.09"
        />

        {/* Engraved Level Number or Lock */}
        {locked ? (
          <g transform="translate(49,47)">
            <rect x="3" y="9" width="16" height="12" rx="2.5" fill="#475569" stroke="#94A3B8" strokeWidth="1.4" />
            <path d="M7 9 V6 a4 4 0 0 1 8 0 v3" fill="none" stroke="#94A3B8" strokeWidth="1.8" />
          </g>
        ) : showLevel ? (
          <>
            <text
              x="60"
              y="47"
              textAnchor="middle"
              fill={palette.rimLight}
              fontSize="10"
              fontWeight="800"
              letterSpacing="1.8"
              opacity="0.9"
            >
              LVL
            </text>
            <text
              x="60"
              y="72"
              textAnchor="middle"
              fill={palette.text}
              fontSize={safeLevel >= 100 ? "22" : "28"}
              fontWeight="900"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {safeLevel}
            </text>
          </>
        ) : (
          <polygon
            points="60,42 66,54 78,56 69,64 71,76 60,70 49,76 51,64 42,56 54,54"
            fill={palette.rimLight}
            opacity="0.92"
          />
        )}

        {/* Bottom Star Pips (0..5) */}
        {starCount > 0 ? (
          <g transform="translate(0, 0)">
            {Array.from({ length: starCount }, (_, idx) => {
              const spacing = 11;
              const startX = 60 - ((starCount - 1) * spacing) / 2;
              const cx = startX + idx * spacing;
              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy="108"
                  r="3.2"
                  fill={palette.crown}
                  stroke={palette.rimDark}
                  strokeWidth="0.9"
                />
              );
            })}
          </g>
        ) : null}
      </svg>
    </div>
  );
}

/**
 * GAME-STYLE LEVEL-UP SHOWCASE BANNER
 * Displays the player's current glowing crest, XP level bar with milestone ticks,
 * and a locked preview of their next rank crest.
 */
export function LevelUpShowcaseCard({
  level,
  lifetimeXp,
  xpIntoLevel,
  xpNeededForNextLevel,
  progressPct,
  currentRankTitle,
  nextRankTitle,
  nextRankMinLevel,
  className = ""
}: {
  level: number;
  lifetimeXp: number;
  xpIntoLevel: number;
  xpNeededForNextLevel: number;
  progressPct: number;
  currentRankTitle: string;
  nextRankTitle: string | null;
  nextRankMinLevel: number | null;
  className?: string;
}) {
  const tier = getAthleteTierFromLevel(level);
  const palette = CREST_PALETTES[tier];
  const nextTier = nextRankMinLevel ? getAthleteTierFromLevel(nextRankMinLevel) : null;
  const clampedPct = Math.max(0, Math.min(100, Math.round(progressPct)));

  return (
    <div
      className={`fd-badge-shimmer relative overflow-hidden rounded-2xl border p-4 sm:p-5 ${palette.cardBorder} ${className}`}
    >
      <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Current Crest + Player Title */}
        <div className="flex items-center gap-4">
          <GameRankCrest level={level} size="lg" animated />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/35 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest ${palette.rarityText}`}
              >
                <Sparkles className="h-3 w-3" />
                {RANK_TIER_LABELS[tier].rarity}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 tabular-nums">
                {lifetimeXp.toLocaleString()} Lifetime XP
              </span>
            </div>
            <h2 className="mt-1 text-lg font-black tracking-tight text-white sm:text-xl">
              {currentRankTitle}
            </h2>
            <p className="text-xs text-slate-300 tabular-nums">
              Level <strong className="text-white">{level}</strong> • {xpIntoLevel} XP earned this
              level • <strong className={palette.rarityText}>{xpNeededForNextLevel} XP</strong> to
              Level {level + 1}
            </p>
          </div>
        </div>

        {/* Next Rank Crest Preview */}
        {nextTier && nextRankTitle && nextRankMinLevel ? (
          <div className="flex items-center gap-3 self-start rounded-xl border border-white/10 bg-black/30 px-3.5 py-2 sm:self-center">
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Next Rank
              </div>
              <div className="text-xs font-extrabold text-white">{nextRankTitle}</div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                Unlocks Lv {nextRankMinLevel}
              </div>
            </div>
            <GameRankCrest
              level={nextRankMinLevel}
              tierOverride={nextTier}
              size="sm"
              locked
              showLevel={false}
            />
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 self-start rounded-xl border border-fuchsia-400/40 bg-fuchsia-950/40 px-3 py-2 text-xs font-bold text-fuchsia-200 sm:self-center">
            <Crown className="h-4 w-4 text-amber-300" />
            <span>Max League Reached</span>
          </div>
        )}
      </div>

      {/* Glowing Game XP Level Bar with Milestone Ticks */}
      <div className="relative z-10 mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold tabular-nums">
          <span className="text-slate-300">LVL {level}</span>
          <span className={palette.rarityText}>{clampedPct}% TO LEVEL UP</span>
          <span className="text-slate-300">LVL {level + 1}</span>
        </div>
        <div className="relative h-3 w-full overflow-hidden rounded-full border border-white/10 bg-black/45">
          <div
            className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${palette.barGradient}`}
            style={{ width: `${clampedPct}%` }}
          />
          {/* Game segment ticks */}
          <div className="pointer-events-none absolute inset-0 grid grid-cols-4">
            <div className="border-r border-black/40" />
            <div className="border-r border-black/40" />
            <div className="border-r border-black/40" />
            <div />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 1. Leaderboard Standing & Podium Game Crest Badge
 * Differentiates Co-#1 / #1 Gold Winged Shield, #2 Silver Crest, #3 Bronze Crest,
 * Top-10 Platinum Hex, Contender Iron Hex, and Calibrating dashed Hex.
 */
export function RankBadge({
  rank,
  isTied = false,
  isCalibrating = false,
  variant = "square",
  className = ""
}: {
  rank: number | null;
  isTied?: boolean;
  isCalibrating?: boolean;
  variant?: "square" | "pill";
  className?: string;
}) {
  if (isCalibrating || rank === null || rank <= 0) {
    if (variant === "pill") {
      return (
        <Badge tone="neutral" className={`border-dashed ${className}`} title="Calibrating Baseline">
          <Clock className="h-3 w-3" />
          <span>Calibrating</span>
        </Badge>
      );
    }
    return (
      <span
        title="Calibrating baseline (<6 qualifying workouts)"
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-dashed border-white/20 bg-canvas-subtle text-xs font-bold text-slate-400 ${className}`}
      >
        —
      </span>
    );
  }

  if (variant === "pill") {
    if (rank === 1) {
      return (
        <Badge
          tone="gold"
          className={className}
          title={isTied ? "Co-Rank #1 Champion" : "Rank #1 Champion"}
        >
          <Crown className="h-3.5 w-3.5 text-amber-300" />
          <span>{isTied ? "Co-Rank #1" : "Rank #1"}</span>
        </Badge>
      );
    }
    if (rank === 2) {
      return (
        <Badge tone="silver" className={className} title="Rank #2 Silver Podium">
          <Medal className="h-3.5 w-3.5 text-slate-200" />
          <span>Rank #2</span>
        </Badge>
      );
    }
    if (rank === 3) {
      return (
        <Badge tone="bronze" className={className} title="Rank #3 Bronze Podium">
          <Award className="h-3.5 w-3.5 text-orange-300" />
          <span>Rank #3</span>
        </Badge>
      );
    }
    return (
      <Badge tone={rank <= 10 ? "platinum" : "neutral"} className={className}>
        <span>Rank #{rank}</span>
      </Badge>
    );
  }

  const label = rank === 1 && isTied ? "Co#1" : `#${rank}`;
  const visual =
    rank === 1
      ? {
          rim: "#FDE047",
          dark: "#92400E",
          bodyTop: "#78350F",
          bodyBot: "#1C0E03",
          text: "#FEF9C3",
          glow: "drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]",
          title: isTied ? "Co-Rank #1 Champion (Tied Fair Score)" : "Rank #1 Champion"
        }
      : rank === 2
        ? {
            rim: "#F8FAFC",
            dark: "#475569",
            bodyTop: "#334155",
            bodyBot: "#0F172A",
            text: "#F8FAFC",
            glow: "drop-shadow-[0_0_6px_rgba(203,213,225,0.35)]",
            title: "Rank #2 Silver Podium"
          }
        : rank === 3
          ? {
              rim: "#FDBA74",
              dark: "#7C2D12",
              bodyTop: "#5C2109",
              bodyBot: "#1C0A05",
              text: "#FFEDD5",
              glow: "drop-shadow-[0_0_6px_rgba(234,88,12,0.35)]",
              title: "Rank #3 Bronze Podium"
            }
          : rank <= 10
            ? {
                rim: "#67E8F9",
                dark: "#155E75",
                bodyTop: "#0E3C4C",
                bodyBot: "#061520",
                text: "#CFFAFE",
                glow: "",
                title: `Top 10 Contender (#${rank})`
              }
            : {
                rim: "#64748B",
                dark: "#1E293B",
                bodyTop: "#1E293B",
                bodyBot: "#090D16",
                text: "#CBD5E1",
                glow: "",
                title: `Rank #${rank}`
              };

  return (
    <span
      title={visual.title}
      className={`relative inline-flex h-10 w-10 shrink-0 items-center justify-center ${visual.glow} ${className}`}
    >
      <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
        {rank === 1 ? (
          <path
            d="M15 11 L18 4 L22 9 L24 3 L26 9 L30 4 L33 11 Z"
            fill="#FDE047"
            stroke="#92400E"
            strokeWidth="1"
          />
        ) : null}
        {rank <= 3 ? (
          <>
            <path
              d="M24 9 L40 15 L38 32 Q36 40 24 46 Q12 40 10 32 L8 15 Z"
              fill={visual.rim}
              stroke={visual.dark}
              strokeWidth="1.2"
            />
            <path
              d="M24 12.5 L36.5 17.5 L35 31 Q33.2 37.5 24 42.2 Q14.8 37.5 13 31 L11.5 17.5 Z"
              fill={visual.bodyTop}
            />
          </>
        ) : (
          <>
            <polygon
              points="24,4 42,14 42,34 24,44 6,34 6,14"
              fill={visual.rim}
              stroke={visual.dark}
              strokeWidth="1.2"
            />
            <polygon points="24,8 38.5,16 38.5,32 24,40 9.5,32 9.5,16" fill={visual.bodyTop} />
          </>
        )}
      </svg>
      <span
        className={`absolute ${
          rank === 1 ? "top-[16px]" : "inset-0 flex items-center justify-center"
        } text-[10px] font-black leading-none tracking-tight tabular-nums`}
        style={{ color: visual.text }}
      >
        {label}
      </span>
    </span>
  );
}

/**
 * 2. Athlete League Rank Badge (Rookie -> Bronze -> Silver -> Gold -> Platinum -> Diamond)
 */
export function AthleteRankBadge({
  level,
  showLevel = true,
  fullTitle = false,
  className = ""
}: {
  level: number;
  showLevel?: boolean;
  fullTitle?: boolean;
  className?: string;
}) {
  const safeLevel = Math.max(1, Math.floor(level));
  const tier = getAthleteTierFromLevel(safeLevel);
  const labels = RANK_TIER_LABELS[tier];

  return (
    <Badge
      tone={RANK_TIER_TONE[tier]}
      title={`${labels.full} • ${labels.rarity} • Level ${safeLevel}`}
      className={className}
    >
      {renderLeagueTierIcon(tier, "h-3 w-3")}
      <span className="font-bold">{fullTitle ? labels.full : labels.short}</span>
      {showLevel ? <span className="opacity-80">• Lv {safeLevel}</span> : null}
    </Badge>
  );
}

/**
 * 3. Badge Rank Tier Pill (Bronze / Silver / Gold / Platinum / Diamond)
 */
export function BadgeRankTierPill({
  tier,
  className = ""
}: {
  tier: UIBadgeRankTier;
  className?: string;
}) {
  return (
    <Badge tone={RANK_TIER_TONE[tier]} className={className}>
      {renderLeagueTierIcon(tier, "h-3 w-3")}
      <span>{RANK_TIER_LABELS[tier].rarity}</span>
    </Badge>
  );
}

/**
 * 4. Weekly Consistency Case Badge
 */
export function ConsistencyCaseBadge({
  activeDays,
  targetDays,
  streakWeeks = 0,
  className = ""
}: {
  activeDays: number;
  targetDays: number;
  streakWeeks?: number;
  className?: string;
}) {
  const safeTarget = Math.max(targetDays, 1);
  const safeActive = Math.max(activeDays, 0);
  const pct = Math.min(Math.round((safeActive / safeTarget) * 100), 100);
  const remaining = Math.max(safeTarget - safeActive, 0);

  if (pct >= 100 && streakWeeks >= 4) {
    return (
      <Badge tone="gold" className={className} title="100% Weekly Target + 4+ Week Iron Streak">
        <Flame className="h-3 w-3 text-amber-300" />
        <span>100% • {streakWeeks}w Streak</span>
      </Badge>
    );
  }

  if (pct >= 100) {
    return (
      <Badge tone="consistency" className={className} title="100% Weekly Personal Target Met">
        <CheckCircle2 className="h-3 w-3" />
        <span>Target Met</span>
      </Badge>
    );
  }

  if (remaining === 1 || pct >= 75) {
    return (
      <Badge tone="xp" className={className} title="Almost at 100% weekly goal">
        <Zap className="h-3 w-3" />
        <span>{remaining === 1 ? "1 Day Left" : `${pct}% Goal`}</span>
      </Badge>
    );
  }

  if (pct >= 40) {
    return (
      <Badge tone="info" className={className} title="Steady mid-week momentum">
        <TrendingUp className="h-3 w-3" />
        <span>On Track ({pct}%)</span>
      </Badge>
    );
  }

  if (safeActive >= 1) {
    return (
      <Badge tone="neutral" className={className} title="Started weekly active days">
        <Sparkles className="h-3 w-3 text-consistency-bright" />
        <span>Warming Up</span>
      </Badge>
    );
  }

  return (
    <Badge tone="neutral" className={className} title="Scheduled rest days never penalize you">
      <Moon className="h-3 w-3 text-slate-400" />
      <span>Rest Protected</span>
    </Badge>
  );
}

/**
 * 5. Personal Improvement Case Badge
 */
export function ImprovementCaseBadge({
  improvementPct,
  calibratingWorkoutsCount = 6,
  className = ""
}: {
  improvementPct: number | null;
  calibratingWorkoutsCount?: number;
  className?: string;
}) {
  if (improvementPct === null || calibratingWorkoutsCount < 6) {
    return (
      <Badge
        tone="neutral"
        className={`border-dashed ${className}`}
        title="Requires ≥14 days and ≥6 qualifying workouts to calibrate"
      >
        <Clock className="h-3 w-3" />
        <span>Calibrating ({Math.min(calibratingWorkoutsCount, 6)}/6)</span>
      </Badge>
    );
  }

  if (improvementPct >= 25) {
    return (
      <Badge tone="diamond" className={className} title="Breakout 30-day self-improvement surge">
        <Zap className="h-3 w-3" />
        <span>Breakout +{improvementPct}%</span>
      </Badge>
    );
  }

  if (improvementPct >= 10) {
    return (
      <Badge tone="improve" className={className} title="Strong 30-day growth vs baseline">
        <TrendingUp className="h-3 w-3" />
        <span>+{improvementPct}% Growth</span>
      </Badge>
    );
  }

  if (improvementPct >= 0) {
    return (
      <Badge tone="consistency" className={className} title="Maintaining positive 30-day baseline">
        <CheckCircle2 className="h-3 w-3" />
        <span>+{improvementPct}% Steady</span>
      </Badge>
    );
  }

  return (
    <Badge tone="neutral" className={className} title="Rebuilding cycle vs prior 30-day window">
      <span>{improvementPct}% Rebuild</span>
    </Badge>
  );
}

/**
 * 6. Workout Verification & PB Case Badge
 */
export function VerificationCaseBadge({
  status,
  hasPersonalBest = false,
  compact = false,
  className = ""
}: {
  status: UIVerificationCaseStatus;
  hasPersonalBest?: boolean;
  compact?: boolean;
  className?: string;
}) {
  let badgeNode: React.ReactNode;

  switch (status) {
    case "API_VERIFIED":
      badgeNode = (
        <Badge
          tone="consistency"
          className={className}
          title="Cryptographically synced via official API"
        >
          <ShieldCheck className="h-3 w-3" />
          <span>{compact ? "Verified" : "API Verified"}</span>
        </Badge>
      );
      break;
    case "SCREENSHOT_CONFIRMED":
      badgeNode = (
        <Badge tone="info" className={className} title="Extracted and confirmed via Screenshot OCR">
          <Camera className="h-3 w-3" />
          <span>{compact ? "OCR" : "OCR Verified"}</span>
        </Badge>
      );
      break;
    case "FLAGGED_PENDING_REVIEW":
      badgeNode = (
        <Badge
          tone="warning"
          className={className}
          title="XP temporarily held pending fair-play review"
        >
          <AlertTriangle className="h-3 w-3" />
          <span>{compact ? "Held" : "Fair-Play Hold"}</span>
        </Badge>
      );
      break;
    case "REJECTED":
      badgeNode = (
        <Badge
          tone="danger"
          className={className}
          title="Rejected due to impossible metric anomaly"
        >
          <XCircle className="h-3 w-3" />
          <span>{compact ? "Rejected" : "Rejected XP"}</span>
        </Badge>
      );
      break;
    case "MANUAL_ATTESTED":
    default:
      badgeNode = (
        <Badge tone="neutral" className={className} title="Self-attested workout log">
          <ClipboardCheck className="h-3 w-3" />
          <span>{compact ? "Manual" : "Attested"}</span>
        </Badge>
      );
      break;
  }

  if (!hasPersonalBest) return badgeNode;

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {badgeNode}
      <Badge tone="gold" title="Verified Personal Best (+5 Bonus XP)">
        <Sparkles className="h-3 w-3 text-amber-300" />
        <span>{compact ? "PB" : "Verified PB"}</span>
      </Badge>
    </span>
  );
}

/**
 * 7. Squad & Staff Governance Role Case Badge
 */
export function RoleCaseBadge({
  role,
  scope = "SQUAD",
  className = ""
}: {
  role: UIRoleCase;
  scope?: "SQUAD" | "STAFF";
  className?: string;
}) {
  switch (role) {
    case "SUPER_ADMIN":
      return (
        <Badge tone="diamond" className={className} title="Full platform & RBAC governance">
          <Crown className="h-3 w-3" />
          <span>Super Admin</span>
        </Badge>
      );
    case "MODERATOR":
      return (
        <Badge tone="info" className={className} title="Anti-cheat & community moderation staff">
          <ShieldAlert className="h-3 w-3" />
          <span>Moderator</span>
        </Badge>
      );
    case "OWNER":
      return (
        <Badge tone="gold" className={className} title="Squad Founder & Captain">
          <Crown className="h-3 w-3 text-amber-300" />
          <span>Captain</span>
        </Badge>
      );
    case "ADMIN":
      return (
        <Badge
          tone="platinum"
          className={className}
          title={scope === "STAFF" ? "Platform Administrator" : "Squad Co-Admin"}
        >
          <Shield className="h-3 w-3" />
          <span>{scope === "STAFF" ? "Admin" : "Co-Admin"}</span>
        </Badge>
      );
    case "MEMBER":
    default:
      return (
        <Badge tone="neutral" className={className} title="Active Squad Member">
          <Users className="h-3 w-3" />
          <span>Member</span>
        </Badge>
      );
  }
}

/**
 * 8. Account, Moderation & Risk Severity Case Badges
 */
export function AccountStatusBadge({
  status,
  className = ""
}: {
  status: "ACTIVE" | "SUSPENDED" | "PENDING_DELETION";
  className?: string;
}) {
  if (status === "ACTIVE") {
    return (
      <Badge tone="consistency" className={className}>
        <CheckCircle2 className="h-3 w-3" />
        <span>ACTIVE</span>
      </Badge>
    );
  }
  if (status === "PENDING_DELETION") {
    return (
      <Badge tone="warning" className={className}>
        <Clock className="h-3 w-3" />
        <span>PENDING DELETION</span>
      </Badge>
    );
  }
  return (
    <Badge tone="danger" className={className}>
      <XCircle className="h-3 w-3" />
      <span>SUSPENDED</span>
    </Badge>
  );
}

export function ModerationStatusBadge({
  status,
  className = ""
}: {
  status: "PENDING" | "APPROVED" | "REJECTED";
  className?: string;
}) {
  if (status === "APPROVED") {
    return (
      <Badge tone="consistency" className={className}>
        <CheckCircle2 className="h-3 w-3" />
        <span>APPROVED</span>
      </Badge>
    );
  }
  if (status === "REJECTED") {
    return (
      <Badge tone="danger" className={className}>
        <XCircle className="h-3 w-3" />
        <span>REJECTED</span>
      </Badge>
    );
  }
  return (
    <Badge tone="warning" className={className}>
      <Clock className="h-3 w-3" />
      <span>PENDING REVIEW</span>
    </Badge>
  );
}

export function RiskCaseBadge({
  riskScore,
  className = ""
}: {
  riskScore: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(riskScore)));
  if (clamped >= 80) {
    return (
      <Badge tone="danger" className={className} title="Critical anomaly score requiring review">
        <AlertTriangle className="h-3 w-3" />
        <span>Critical Risk {clamped}/100</span>
      </Badge>
    );
  }
  if (clamped >= 45) {
    return (
      <Badge tone="warning" className={className} title="Elevated anomaly score">
        <ShieldAlert className="h-3 w-3" />
        <span>Elevated Risk {clamped}/100</span>
      </Badge>
    );
  }
  return (
    <Badge tone="consistency" className={className} title="Normal metric profile">
      <ShieldCheck className="h-3 w-3" />
      <span>Low Risk {clamped}/100</span>
    </Badge>
  );
}

/**
 * 9. GAME-STYLE ACHIEVEMENT TROPHY MEDAL & CARD
 */
export interface AchievementBadgeCardItem {
  code: string;
  title: string;
  description: string;
  rankTier: UIBadgeRankTier;
  caseCategory: UIBadgeCaseCategory;
  caseTriggerLabel: string;
  iconKey:
    | "flame"
    | "trophy"
    | "crown"
    | "trending"
    | "shield"
    | "dumbbell"
    | "users"
    | "sparkles"
    | "medal"
    | "zap";
  xpReward: number;
  unlocked: boolean;
  progressPct: number;
  progressLabel: string;
}

function renderBadgeEmblemIcon(
  iconKey: AchievementBadgeCardItem["iconKey"],
  className = "h-6 w-6"
) {
  switch (iconKey) {
    case "crown":
      return <Crown className={className} aria-hidden="true" />;
    case "trophy":
      return <Trophy className={className} aria-hidden="true" />;
    case "medal":
      return <Medal className={className} aria-hidden="true" />;
    case "trending":
      return <TrendingUp className={className} aria-hidden="true" />;
    case "shield":
      return <ShieldCheck className={className} aria-hidden="true" />;
    case "dumbbell":
      return <Dumbbell className={className} aria-hidden="true" />;
    case "users":
      return <Users className={className} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={className} aria-hidden="true" />;
    case "zap":
      return <Zap className={className} aria-hidden="true" />;
    case "flame":
    default:
      return <Flame className={className} aria-hidden="true" />;
  }
}

/**
 * Game-style sculpted SVG medal centerpiece for Achievement cards.
 */
function GameAchievementMedal({
  tier,
  iconKey,
  unlocked
}: {
  tier: UIBadgeRankTier;
  iconKey: AchievementBadgeCardItem["iconKey"];
  unlocked: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const palette = CREST_PALETTES[tier];
  const rimGrad = `fd-m-rim-${uid}`;
  const bodyGrad = `fd-m-body-${uid}`;

  return (
    <div
      className={`relative mx-auto flex h-20 w-20 items-center justify-center transition-transform duration-300 group-hover:scale-105 ${
        unlocked ? "" : "opacity-45 grayscale"
      }`}
    >
      {unlocked ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 rounded-full opacity-55 blur-lg"
          style={{ background: palette.glow }}
        />
      ) : null}

      <svg
        viewBox="0 0 88 88"
        className="relative h-full w-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={rimGrad} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.rimLight} />
            <stop offset="50%" stopColor={palette.core} />
            <stop offset="100%" stopColor={palette.rimDark} />
          </linearGradient>
          <linearGradient id={bodyGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.bodyTop} />
            <stop offset="100%" stopColor={palette.bodyBottom} />
          </linearGradient>
        </defs>

        {/* Decorative wings / laurel points for higher tiers */}
        {tier === "GOLD" || tier === "PLATINUM" || tier === "DIAMOND" ? (
          <g fill={`url(#${rimGrad})`} opacity="0.92">
            <path d="M22 36 L6 27 L12 40 L4 42 L18 49 L22 44 Z" />
            <path d="M66 36 L82 27 L76 40 L84 42 L70 49 L66 44 Z" />
          </g>
        ) : null}

        {/* Outer metallic crest shape by rarity tier */}
        {tier === "DIAMOND" ? (
          <>
            <polygon
              points="44,6 76,44 44,82 12,44"
              fill={`url(#${rimGrad})`}
              stroke={palette.rimLight}
              strokeWidth="1.2"
            />
            <polygon points="44,12 70,44 44,76 18,44" fill={`url(#${bodyGrad})`} />
          </>
        ) : tier === "PLATINUM" ? (
          <>
            <polygon
              points="44,8 73,24 73,60 44,78 15,60 15,24"
              fill={`url(#${rimGrad})`}
              stroke={palette.rimLight}
              strokeWidth="1.2"
            />
            <polygon points="44,13 68,27 68,57 44,72 20,57 20,27" fill={`url(#${bodyGrad})`} />
          </>
        ) : tier === "GOLD" ? (
          <>
            <path
              d="M44 10 L70 19 L68 51 Q66 66 44 78 Q22 66 20 51 L18 19 Z"
              fill={`url(#${rimGrad})`}
              stroke={palette.rimLight}
              strokeWidth="1.2"
            />
            <path
              d="M44 15 L65 23 L63 49 Q61 62 44 72 Q27 62 25 49 L23 23 Z"
              fill={`url(#${bodyGrad})`}
            />
          </>
        ) : tier === "SILVER" ? (
          <>
            <polygon
              points="44,10 70,22 70,56 44,76 18,56 18,22"
              fill={`url(#${rimGrad})`}
              stroke={palette.rimLight}
              strokeWidth="1"
            />
            <polygon points="44,15 65,25 65,53 44,70 23,53 23,25" fill={`url(#${bodyGrad})`} />
          </>
        ) : (
          <>
            <circle
              cx="44"
              cy="44"
              r="30"
              fill={`url(#${rimGrad})`}
              stroke={palette.rimLight}
              strokeWidth="1"
            />
            <circle cx="44" cy="44" r="24" fill={`url(#${bodyGrad})`} />
          </>
        )}

        {/* Inner specular rim */}
        <circle cx="44" cy="36" r="14" fill="#FFFFFF" opacity="0.06" />
      </svg>

      {/* Center Emblem Icon */}
      <span
        className="absolute inset-0 flex items-center justify-center"
        style={{ color: unlocked ? palette.text : "#94A3B8" }}
      >
        {unlocked ? renderBadgeEmblemIcon(iconKey, "h-7 w-7") : <Lock className="h-6 w-6" />}
      </span>
    </div>
  );
}

export function AchievementBadgeCard({ badge }: { badge: AchievementBadgeCardItem }) {
  const palette = CREST_PALETTES[badge.rankTier];
  const tierMeta = RANK_TIER_LABELS[badge.rankTier];

  return (
    <div
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-center transition duration-200 ${
        badge.unlocked
          ? `fd-badge-shimmer ${palette.cardBorder} hover:-translate-y-0.5 text-white`
          : "border-dashed border-white/15 bg-canvas/55 text-slate-400 hover:border-white/25"
      }`}
    >
      {/* Top Rarity Bar */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest ${
            badge.unlocked
              ? `border-white/15 bg-black/35 ${palette.rarityText}`
              : "border-white/10 bg-canvas-subtle text-slate-500"
          }`}
        >
          {tierMeta.rarity}
        </span>

        <span
          className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
            badge.unlocked
              ? "border-orange-500/40 bg-xp-muted text-xp-bright"
              : "border-white/10 bg-canvas-subtle text-slate-500"
          }`}
        >
          +{badge.xpReward} XP
        </span>
      </div>

      {/* Sculpted Game Medal Centerpiece */}
      <div className="relative z-10 my-3">
        <GameAchievementMedal
          tier={badge.rankTier}
          iconKey={badge.iconKey}
          unlocked={badge.unlocked}
        />
      </div>

      {/* Title & Case Trigger */}
      <div className="relative z-10 flex-1">
        <div
          className={`text-[10px] font-bold uppercase tracking-wider ${
            badge.unlocked ? palette.rarityText : "text-slate-500"
          }`}
        >
          {badge.caseTriggerLabel}
        </div>
        <h3
          className={`mt-1 text-sm font-black tracking-tight ${
            badge.unlocked ? "text-white" : "text-slate-300"
          }`}
        >
          {badge.title}
        </h3>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{badge.description}</p>
      </div>

      {/* Star Pips + Unlock Progress Bar */}
      <div className="relative z-10 mt-3.5 border-t border-white/[0.06] pt-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tabular-nums">
          <span className={badge.unlocked ? "text-consistency-bright" : "text-slate-400"}>
            {badge.unlocked ? "UNLOCKED ✓" : badge.progressLabel}
          </span>
          <span className={badge.unlocked ? palette.rarityText : "text-slate-500"}>
            {badge.rankTier}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full border border-white/10 bg-black/45">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              badge.unlocked ? `bg-gradient-to-r ${palette.barGradient}` : "bg-slate-600"
            }`}
            style={{ width: `${badge.progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
