import { prisma } from "./prisma";
import type { GoalWithRelations } from "@/types";

export async function getGoalTree(): Promise<GoalWithRelations[]> {
  const allGoals = await prisma.goal.findMany({
    where: { status: { not: "ARCHIVED" } },
    include: {
      metrics: {
        include: { entries: { orderBy: { recordedAt: "desc" }, take: 90 } },
      },
      notes: { orderBy: { createdAt: "desc" } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return buildTree(allGoals as unknown as GoalWithRelations[]);
}

export function buildTree(goals: GoalWithRelations[]): GoalWithRelations[] {
  const map = new Map<string, GoalWithRelations>();
  const roots: GoalWithRelations[] = [];

  for (const goal of goals) {
    map.set(goal.id, { ...goal, children: [] });
  }

  for (const goal of goals) {
    const node = map.get(goal.id)!;
    if (goal.parentId && map.has(goal.parentId)) {
      map.get(goal.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export async function getGoalDepth(parentId: string | null): Promise<number> {
  if (!parentId) return 0;
  const parent = await prisma.goal.findUnique({ where: { id: parentId } });
  return parent ? parent.depth + 1 : 0;
}

export async function updateMetricCurrentValue(metricId: string): Promise<void> {
  const metric = await prisma.metric.findUnique({
    where: { id: metricId },
    include: {
      entries: { orderBy: { recordedAt: "desc" }, take: 90 },
    },
  });

  if (!metric) return;

  const entries = metric.entries;
  if (entries.length === 0) return;

  const now = Date.now();
  const days7 = 7 * 24 * 60 * 60 * 1000;
  const days30 = 30 * 24 * 60 * 60 * 1000;

  let currentValue: number;

  switch (metric.aggregation) {
    case "LATEST":
      currentValue = entries[0].value;
      break;
    case "AVERAGE_7D": {
      const recent = entries.filter(
        (e) => now - new Date(e.recordedAt).getTime() <= days7
      );
      currentValue = recent.length
        ? recent.reduce((s, e) => s + e.value, 0) / recent.length
        : entries[0].value;
      break;
    }
    case "AVERAGE_30D": {
      const recent = entries.filter(
        (e) => now - new Date(e.recordedAt).getTime() <= days30
      );
      currentValue = recent.length
        ? recent.reduce((s, e) => s + e.value, 0) / recent.length
        : entries[0].value;
      break;
    }
    case "SUM":
      currentValue = entries.reduce((s, e) => s + e.value, 0);
      break;
    case "MIN":
      currentValue = Math.min(...entries.map((e) => e.value));
      break;
    case "MAX":
      currentValue = Math.max(...entries.map((e) => e.value));
      break;
    default:
      currentValue = entries[0].value;
  }

  await prisma.metric.update({
    where: { id: metricId },
    data: { currentValue },
  });
}
