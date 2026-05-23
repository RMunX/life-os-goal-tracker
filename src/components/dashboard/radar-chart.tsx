"use client";

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { CategoryScore } from "@/types";
import { categoryLabel, scoreHex } from "@/lib/utils";

interface CategoryRadarProps {
  categories: CategoryScore[];
}

export function CategoryRadar({ categories }: CategoryRadarProps) {
  const data = categories.map((c) => ({
    category: categoryLabel(c.category),
    score: Math.round(c.score),
    fullMark: 100,
  }));

  const avgScore = data.reduce((s, d) => s + d.score, 0) / data.length;

  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
        <PolarGrid stroke="rgba(255,255,255,0.1)" />
        <PolarAngleAxis
          dataKey="category"
          tick={{ fill: "rgba(255,255,255,0.6)", fontSize: 12 }}
        />
        <Radar
          name="Score"
          dataKey="score"
          stroke={scoreHex(avgScore)}
          fill={scoreHex(avgScore)}
          fillOpacity={0.2}
          strokeWidth={2}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "#18181b",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px",
            color: "#fff",
          }}
          formatter={(value: unknown) => [`${value}/100`, "Score"]}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
