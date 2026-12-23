"use client";

import type { Verdict } from "@/lib/analyzeMessage";

interface RiskGaugeProps {
  score: number;
  verdict: Verdict;
  unitLabel?: string;
}

const VERDICT_STROKE: Record<Verdict, string> = {
  Safe: "#059669",
  Suspicious: "#d97706",
  "Likely Scam": "#dc2626",
};

const VERDICT_TRACK: Record<Verdict, string> = {
  Safe: "#d1fae5",
  Suspicious: "#fef3c7",
  "Likely Scam": "#fee2e2",
};

const VERDICT_TEXT: Record<Verdict, string> = {
  Safe: "text-emerald-700",
  Suspicious: "text-amber-700",
  "Likely Scam": "text-red-700",
};

export function RiskGauge({
  score,
  verdict,
  unitLabel = "/ 100 risk",
}: RiskGaugeProps) {
  const clampedScore = Math.min(100, Math.max(0, Math.round(score)));
  const size = 116;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clampedScore / 100) * circumference;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Risk score ${clampedScore} out of 100, verdict ${verdict}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={VERDICT_TRACK[verdict]}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={VERDICT_STROKE[verdict]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span
          className={`text-3xl font-bold tracking-tight tabular-nums ${VERDICT_TEXT[verdict]}`}
        >
          {clampedScore}
        </span>
        <span className="mt-1 text-[11px] font-medium text-slate-500">
          {unitLabel}
        </span>
      </div>
    </div>
  );
}
