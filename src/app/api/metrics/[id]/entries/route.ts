import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CreateMetricEntrySchema } from "@/lib/validation";
import { updateMetricCurrentValue } from "@/lib/goals";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const days = parseInt(searchParams.get("days") ?? "30");
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  try {
    const entries = await prisma.metricEntry.findMany({
      where: { metricId: id, recordedAt: { gte: since } },
      orderBy: { recordedAt: "desc" },
    });

    return NextResponse.json(entries);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch entries" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await req.json();
    const data = CreateMetricEntrySchema.parse(body);

    const entry = await prisma.metricEntry.create({
      data: {
        metricId: id,
        value: data.value,
        recordedAt: data.recordedAt ? new Date(data.recordedAt) : new Date(),
        source: data.source,
        rawPayload: data.rawPayload as unknown as Record<string, string>,
      },
    });

    // Update current value on metric (synchronous, < 200ms)
    await updateMetricCurrentValue(id);

    return NextResponse.json(entry, { status: 201 });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "errors" in err) {
      return NextResponse.json({ error: "Validation failed", details: (err as { errors: unknown }).errors }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to create entry" }, { status: 500 });
  }
}
