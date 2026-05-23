import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeGoalScore } from "@/lib/score-engine";
import type { GoalWithRelations } from "@/types";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
    const influence = settings?.ownMetricInfluence ?? 0.3;

    const goal = await prisma.goal.findUnique({
      where: { id },
      include: {
        metrics: { include: { entries: { orderBy: { recordedAt: "desc" }, take: 90 } } },
        notes: true,
        children: {
          include: {
            metrics: { include: { entries: { orderBy: { recordedAt: "desc" }, take: 90 } } },
            notes: true,
            children: {
              include: {
                metrics: { include: { entries: { take: 30 } } },
                notes: true,
                children: true,
              },
            },
          },
        },
      },
    });

    if (!goal) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }

    const score = computeGoalScore(goal as unknown as GoalWithRelations, influence);
    return NextResponse.json(score);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to compute score" }, { status: 500 });
  }
}
