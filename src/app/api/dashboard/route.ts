import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGoalTree } from "@/lib/goals";
import { computeLifeScore, computeGoalScore, computeStreak } from "@/lib/score-engine";
import type { CategoryWeights, GoalWithRelations } from "@/types";

export async function GET() {
  try {
    const [goals, settings, snapshots] = await Promise.all([
      getGoalTree(),
      prisma.settings.findUnique({ where: { id: "singleton" } }),
      prisma.scoreSnapshot.findMany({
        where: {
          entityType: "life",
          entityId: "global",
          recordedAt: { gte: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000) },
        },
        orderBy: { recordedAt: "asc" },
      }),
    ]);

    const weights = (settings?.categoryWeights as CategoryWeights) ?? {
      LIFE: 17,
      FINANCE: 17,
      CAREER: 17,
      PRODUCTIVITY: 17,
      HEALTH: 16,
      RELATIONSHIP: 16,
    };

    const lifeScore = computeLifeScore(goals, weights, settings?.ownMetricInfluence ?? 0.3);

    // Build trend from snapshots (group by day, take last per day)
    const trendMap = new Map<string, number>();
    for (const snap of snapshots) {
      const day = snap.recordedAt.toISOString().split("T")[0];
      trendMap.set(day, snap.score);
    }
    const trend = Array.from(trendMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, score]) => ({ date, score, categoryScores: {} }));

    lifeScore.trend = trend;

    // At-risk goals
    const allGoals = flattenGoals(goals);
    const atRiskGoals = allGoals
      .map((g) => ({ goal: g, score: computeGoalScore(g, settings?.ownMetricInfluence ?? 0.3) }))
      .filter(({ score }) => score.score < 40)
      .sort((a, b) => {
        const aDate = a.goal.targetDate ? new Date(a.goal.targetDate).getTime() : Infinity;
        const bDate = b.goal.targetDate ? new Date(b.goal.targetDate).getTime() : Infinity;
        return aDate - bDate;
      })
      .slice(0, 5)
      .map(({ goal }) => goal);

    // Streaks
    const streakMetrics = await prisma.metric.findMany({
      where: { type: "STREAK" },
      include: {
        goal: true,
        entries: { orderBy: { recordedAt: "desc" }, take: 100 },
      },
    });

    const streaks = streakMetrics.map((m) => {
      const { current, longest } = computeStreak(m.entries);
      return {
        goalId: m.goalId,
        goalTitle: m.goal.title,
        metricName: m.name,
        currentStreak: current,
        longestStreak: longest,
        lastEntry: m.entries[0]?.recordedAt?.toISOString() ?? null,
      };
    });

    return NextResponse.json({
      lifeScore,
      atRiskGoals,
      streaks,
      recentActivity: [],
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to load dashboard" }, { status: 500 });
  }
}

function flattenGoals(goals: GoalWithRelations[]): GoalWithRelations[] {
  const result: GoalWithRelations[] = [];
  for (const g of goals) {
    result.push(g);
    if (g.children?.length) {
      result.push(...flattenGoals(g.children));
    }
  }
  return result;
}
