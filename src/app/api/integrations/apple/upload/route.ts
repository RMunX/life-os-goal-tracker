import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AppleHealthUploadSchema } from "@/lib/validation";
import { updateMetricCurrentValue } from "@/lib/goals";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = AppleHealthUploadSchema.parse(body);

    const healthMetrics = await prisma.metric.findMany({
      where: { dataSource: "APPLE_HEALTH", externalMetricKey: { not: null } },
    });

    let recordsSynced = 0;

    for (const item of data.metrics) {
      const matchedMetrics = healthMetrics.filter(
        (m) => m.externalMetricKey === item.key
      );

      for (const metric of matchedMetrics) {
        await prisma.metricEntry.create({
          data: {
            metricId: metric.id,
            value: item.value,
            recordedAt: new Date(item.recordedAt),
            source: "APPLE_HEALTH",
            rawPayload: item as unknown as Record<string, string>,
          },
        });

        await updateMetricCurrentValue(metric.id);
        recordsSynced++;
      }
    }

    return NextResponse.json({ synced: recordsSynced });
  } catch (err: unknown) {
    if (err && typeof err === "object" && "errors" in err) {
      return NextResponse.json({ error: "Validation failed", details: (err as { errors: unknown }).errors }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
