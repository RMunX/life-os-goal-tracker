import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGoalTree, getGoalDepth } from "@/lib/goals";
import { CreateGoalSchema } from "@/lib/validation";

export async function GET() {
  try {
    const tree = await getGoalTree();
    return NextResponse.json(tree);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch goals" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = CreateGoalSchema.parse(body);

    const depth = await getGoalDepth(data.parentId ?? null);
    if (depth > 2) {
      return NextResponse.json({ error: "Maximum goal depth (3 levels) exceeded" }, { status: 400 });
    }

    const goal = await prisma.goal.create({
      data: {
        title: data.title,
        description: data.description,
        category: data.category,
        parentId: data.parentId ?? null,
        depth,
        weight: data.weight,
        sortOrder: data.sortOrder,
        targetDate: data.targetDate ? new Date(data.targetDate) : null,
      },
      include: {
        metrics: { include: { entries: { take: 10 } } },
        notes: true,
      },
    });

    return NextResponse.json({ ...goal, children: [] }, { status: 201 });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "errors" in err) {
      return NextResponse.json({ error: "Validation failed", details: (err as { errors: unknown }).errors }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to create goal" }, { status: 500 });
  }
}
