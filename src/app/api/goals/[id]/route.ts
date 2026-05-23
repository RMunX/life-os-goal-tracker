import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { UpdateGoalSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const goal = await prisma.goal.findUnique({
      where: { id },
      include: {
        metrics: { include: { entries: { orderBy: { recordedAt: "desc" }, take: 90 } } },
        notes: { orderBy: { createdAt: "desc" } },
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

    return NextResponse.json(goal);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch goal" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await req.json();
    const data = UpdateGoalSchema.parse(body);

    const goal = await prisma.goal.update({
      where: { id },
      data: {
        ...data,
        targetDate: data.targetDate ? new Date(data.targetDate) : data.targetDate,
      },
      include: {
        metrics: { include: { entries: { take: 10 } } },
        notes: true,
        children: true,
      },
    });

    return NextResponse.json(goal);
  } catch (err: unknown) {
    if (err && typeof err === "object" && "code" in err && (err as { code: string }).code === "P2025") {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }
    if (err && typeof err === "object" && "errors" in err) {
      return NextResponse.json({ error: "Validation failed", details: (err as { errors: unknown }).errors }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to update goal" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await prisma.goal.update({
      where: { id },
      data: { status: "ARCHIVED" },
    });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "code" in err && (err as { code: string }).code === "P2025") {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to archive goal" }, { status: 500 });
  }
}
