import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGoalTree } from "@/lib/goals";
import { computeLifeScore } from "@/lib/score-engine";
import type { CategoryWeights } from "@/types";

export async function GET() {
  try {
    const [goals, settings] = await Promise.all([
      getGoalTree(),
      prisma.settings.findUnique({ where: { id: "singleton" } }),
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

    // Snapshot for trend tracking (fire and forget)
    prisma.scoreSnapshot
      .create({
        data: {
          entityType: "life",
          entityId: "global",
          score: lifeScore.total,
          breakdown: lifeScore.categories as unknown as Record<string, string>,
        },
      })
      .catch(console.error);

    return NextResponse.json(lifeScore);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to compute scores" }, { status: 500 });
  }
}
