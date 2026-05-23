/**
 * Score Engine — Bottom-up weighted aggregation.
 * All functions are pure, isolated, and unit-testable.
 */

import type {
  GoalWithRelations,
  MetricWithEntries,
  GoalScore,
  MetricScore,
  CategoryScore,
  LifeScore,
  CategoryWeights,
} from "@/types";
import { Category } from "@prisma/client";

const DEFAULT_OWN_METRIC_INFLUENCE = 0.3;

// ─────────────────────────────────────────────
// Metric score (0–100)
// ─────────────────────────────────────────────

export function computeMetricScore(metric: MetricWithEntries): number {
  const current = resolveCurrentValue(metric);

  switch (metric.type) {
    case "BOOLEAN":
      return current >= 1 ? 100 : 0;
    case "PERCENTAGE":
      return clamp(current, 0, 100);
    case "STREAK":
      return clamp((current / metric.targetValue) * 100, 0, 100);
    case "HEALTH_SYNC":
    case "NUMERIC":
    default:
      if (metric.targetValue === 0) return 0;
      return clamp((current / metric.targetValue) * 100, 0, 100);
  }
}

function resolveCurrentValue(metric: MetricWithEntries): number {
  const entries = [...(metric.entries ?? [])].sort(
    (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
  );

  if (entries.length === 0) return metric.currentValue;

  const now = Date.now();
  const days7 = 7 * 24 * 60 * 60 * 1000;
  const days30 = 30 * 24 * 60 * 60 * 1000;

  switch (metric.aggregation) {
    case "LATEST":
      return entries[0].value;

    case "AVERAGE_7D": {
      const recent = entries.filter(
        (e) => now - new Date(e.recordedAt).getTime() <= days7
      );
      return recent.length ? avg(recent.map((e) => e.value)) : entries[0].value;
    }

    case "AVERAGE_30D": {
      const recent = entries.filter(
        (e) => now - new Date(e.recordedAt).getTime() <= days30
      );
      return recent.length ? avg(recent.map((e) => e.value)) : entries[0].value;
    }

    case "SUM":
      return entries.reduce((s, e) => s + e.value, 0);

    case "MIN":
      return Math.min(...entries.map((e) => e.value));

    case "MAX":
      return Math.max(...entries.map((e) => e.value));

    default:
      return entries[0].value;
  }
}

// ─────────────────────────────────────────────
// Goal score
// ─────────────────────────────────────────────

export function computeGoalScore(
  goal: GoalWithRelations,
  ownMetricInfluence = DEFAULT_OWN_METRIC_INFLUENCE
): GoalScore {
  if (goal.scoreOverride !== null && goal.scoreOverride !== undefined) {
    return buildOverriddenScore(goal, ownMetricInfluence);
  }

  const metricScores = (goal.metrics ?? []).map((m) => ({
    metricId: m.id,
    name: m.name,
    score: computeMetricScore(m as MetricWithEntries),
    currentValue: m.currentValue,
    targetValue: m.targetValue,
    weight: m.weight,
  }));

  const ownMetricScore = weightedAverage(
    metricScores.map((m) => ({ value: m.score, weight: m.weight }))
  );

  const childScores = (goal.children ?? [])
    .filter((c) => c.status !== "ARCHIVED")
    .map((child) => computeGoalScore(child, ownMetricInfluence));

  let finalScore: number;
  const hasChildren = childScores.length > 0;
  const hasOwnMetrics = metricScores.length > 0;

  if (!hasChildren && !hasOwnMetrics) {
    finalScore = 0;
  } else if (!hasChildren) {
    finalScore = ownMetricScore;
  } else if (!hasOwnMetrics) {
    finalScore = weightedAverage(
      childScores.map((c) => ({ value: c.score, weight: getChildWeight(goal, c.goalId) }))
    );
  } else {
    const childrenScore = weightedAverage(
      childScores.map((c) => ({ value: c.score, weight: getChildWeight(goal, c.goalId) }))
    );
    finalScore =
      childrenScore * (1 - ownMetricInfluence) +
      ownMetricScore * ownMetricInfluence;
  }

  const childrenWeightedScore = hasChildren
    ? weightedAverage(
        childScores.map((c) => ({ value: c.score, weight: getChildWeight(goal, c.goalId) }))
      )
    : 0;

  return {
    goalId: goal.id,
    title: goal.title,
    score: clamp(finalScore, 0, 100),
    metrics: metricScores,
    children: childScores,
    ownMetricScore,
    ownMetricInfluence: hasOwnMetrics && hasChildren ? ownMetricInfluence : 0,
    breakdown: {
      ownMetricScore,
      childrenScore: childrenWeightedScore,
      weightedChildrenScore: childrenWeightedScore,
      finalScore: clamp(finalScore, 0, 100),
    },
  };
}

function buildOverriddenScore(
  goal: GoalWithRelations,
  ownMetricInfluence: number
): GoalScore {
  const score = clamp(goal.scoreOverride as number, 0, 100);
  return {
    goalId: goal.id,
    title: goal.title,
    score,
    metrics: [],
    children: (goal.children ?? []).map((c) =>
      computeGoalScore(c, ownMetricInfluence)
    ),
    ownMetricScore: score,
    ownMetricInfluence: 0,
    breakdown: {
      ownMetricScore: score,
      childrenScore: 0,
      weightedChildrenScore: 0,
      finalScore: score,
    },
  };
}

function getChildWeight(parent: GoalWithRelations, childId: string): number {
  const child = parent.children?.find((c) => c.id === childId);
  return child?.weight ?? 100;
}

// ─────────────────────────────────────────────
// Category score
// ─────────────────────────────────────────────

export function computeCategoryScore(
  category: Category,
  goals: GoalWithRelations[],
  categoryWeight: number,
  ownMetricInfluence = DEFAULT_OWN_METRIC_INFLUENCE
): CategoryScore {
  const topLevel = goals.filter(
    (g) => g.category === category && g.parentId === null && g.status !== "ARCHIVED"
  );

  const goalScores = topLevel.map((g) => computeGoalScore(g, ownMetricInfluence));

  const score = weightedAverage(
    goalScores.map((gs) => ({
      value: gs.score,
      weight: topLevel.find((g) => g.id === gs.goalId)?.weight ?? 100,
    }))
  );

  return {
    category,
    score: clamp(score, 0, 100),
    goals: goalScores,
    weight: categoryWeight,
  };
}

// ─────────────────────────────────────────────
// Life score
// ─────────────────────────────────────────────

export function computeLifeScore(
  goals: GoalWithRelations[],
  categoryWeights: CategoryWeights,
  ownMetricInfluence = DEFAULT_OWN_METRIC_INFLUENCE
): LifeScore {
  const categories = Object.values(Category) as Category[];

  const categoryScores = categories.map((cat) =>
    computeCategoryScore(
      cat,
      goals,
      categoryWeights[cat] ?? 0,
      ownMetricInfluence
    )
  );

  const totalWeight = categoryScores.reduce((s, c) => s + c.weight, 0);
  const total =
    totalWeight === 0
      ? 0
      : categoryScores.reduce((s, c) => s + c.score * c.weight, 0) / totalWeight;

  return {
    total: clamp(total, 0, 100),
    categories: categoryScores,
    trend: [],
    computedAt: new Date().toISOString(),
  };
}

// ─────────────────────────────────────────────
// Streak computation
// ─────────────────────────────────────────────

export function computeStreak(entries: Array<{ recordedAt: Date | string; value: number }>): {
  current: number;
  longest: number;
} {
  if (entries.length === 0) return { current: 0, longest: 0 };

  const days = entries
    .filter((e) => e.value >= 1)
    .map((e) => toDateString(new Date(e.recordedAt)))
    .filter((v, i, a) => a.indexOf(v) === i)
    .sort()
    .reverse();

  let current = 0;
  let longest = 0;
  let streak = 0;
  let prev: string | null = null;

  for (const day of days) {
    if (prev === null) {
      streak = 1;
    } else {
      const diff = daysBetween(day, prev);
      if (diff === 1) {
        streak++;
      } else {
        streak = 1;
      }
    }
    if (streak > longest) longest = streak;
    prev = day;
  }

  // Check if the streak is still active (last entry today or yesterday)
  const today = toDateString(new Date());
  const yesterday = toDateString(new Date(Date.now() - 86400000));
  current = days[0] === today || days[0] === yesterday ? streak : 0;

  return { current, longest };
}

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function avg(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

export function weightedAverage(
  items: Array<{ value: number; weight: number }>
): number {
  const totalWeight = items.reduce((s, i) => s + i.weight, 0);
  if (totalWeight === 0) return 0;
  return items.reduce((s, i) => s + i.value * i.weight, 0) / totalWeight;
}

export function scoreColor(score: number): string {
  if (score >= 71) return "#22c55e";
  if (score >= 41) return "#f59e0b";
  return "#ef4444";
}

export function scoreLabel(score: number): "good" | "warning" | "danger" {
  if (score >= 71) return "good";
  if (score >= 41) return "warning";
  return "danger";
}

function toDateString(date: Date): string {
  return date.toISOString().split("T")[0];
}

function daysBetween(earlier: string, later: string): number {
  const a = new Date(earlier).getTime();
  const b = new Date(later).getTime();
  return Math.round(Math.abs(b - a) / 86400000);
}
