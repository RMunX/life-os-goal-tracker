"use client";

import { scoreHex } from "@/lib/utils";

interface ScoreGaugeProps {
  score: number;
  size?: "sm" | "md" | "lg";
  label?: string;
}

const SIZES = {
  sm: { r: 28, stroke: 5, fontSize: "text-xl", labelSize: "text-xs", viewBox: 80 },
  md: { r: 44, stroke: 7, fontSize: "text-3xl", labelSize: "text-sm", viewBox: 120 },
  lg: { r: 64, stroke: 9, fontSize: "text-5xl", labelSize: "text-base", viewBox: 160 },
};

export function ScoreGauge({ score, size = "md", label }: ScoreGaugeProps) {
  const cfg = SIZES[size];
  const cx = cfg.viewBox / 2;
  const cy = cfg.viewBox / 2;
  const circumference = 2 * Math.PI * cfg.r;
  const offset = circumference - (score / 100) * circumference;
  const color = scoreHex(score);

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative inline-flex items-center justify-center">
        <svg
          width={cfg.viewBox}
          height={cfg.viewBox}
          viewBox={`0 0 ${cfg.viewBox} ${cfg.viewBox}`}
          className="-rotate-90"
        >
          <circle
            cx={cx}
            cy={cy}
            r={cfg.r}
            strokeWidth={cfg.stroke}
            stroke="rgba(255,255,255,0.1)"
            fill="none"
          />
          <circle
            cx={cx}
            cy={cy}
            r={cfg.r}
            strokeWidth={cfg.stroke}
            stroke={color}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 0.8s ease-in-out, stroke 0.4s" }}
          />
        </svg>
        <span
          className={`absolute font-bold tabular-nums ${cfg.fontSize}`}
          style={{ color }}
        >
          {Math.round(score)}
        </span>
      </div>
      {label && (
        <span className={`text-muted-foreground font-medium ${cfg.labelSize}`}>{label}</span>
      )}
    </div>
  );
}
