import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CreateMetricSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = CreateMetricSchema.parse(body);

    const metric = await prisma.metric.create({
      data: {
        goalId: data.goalId,
        name: data.name,
        description: data.description,
        type: data.type,
        unit: data.unit,
        targetValue: data.targetValue,
        currentValue: data.currentValue,
        aggregation: data.aggregation,
        dataSource: data.dataSource,
        externalMetricKey: data.externalMetricKey,
        weight: data.weight,
      },
      include: { entries: { take: 10 } },
    });

    return NextResponse.json(metric, { status: 201 });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "errors" in err) {
      return NextResponse.json({ error: "Validation failed", details: (err as { errors: unknown }).errors }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to create metric" }, { status: 500 });
  }
}
