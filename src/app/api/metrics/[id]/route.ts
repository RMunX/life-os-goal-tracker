import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { UpdateMetricSchema } from "@/lib/validation";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await req.json();
    const data = UpdateMetricSchema.parse(body);

    const metric = await prisma.metric.update({
      where: { id },
      data,
      include: { entries: { orderBy: { recordedAt: "desc" }, take: 30 } },
    });

    return NextResponse.json(metric);
  } catch (err: unknown) {
    if (err && typeof err === "object" && "code" in err && (err as { code: string }).code === "P2025") {
      return NextResponse.json({ error: "Metric not found" }, { status: 404 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to update metric" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await prisma.metric.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "code" in err && (err as { code: string }).code === "P2025") {
      return NextResponse.json({ error: "Metric not found" }, { status: 404 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to delete metric" }, { status: 500 });
  }
}
