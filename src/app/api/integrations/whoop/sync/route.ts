import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decrypt, encrypt } from "@/lib/encryption";

interface WhoopRecovery {
  score: {
    recovery_score: number;
    hrv_rmssd_milli: number;
    resting_heart_rate: number;
  };
  created_at: string;
}

interface WhoopSleep {
  score: {
    sleep_performance_percentage: number;
    total_in_bed_time_milli: number;
  };
  start: string;
}

interface WhoopWorkout {
  score: {
    strain: number;
  };
  start: string;
}

async function refreshToken(integration: {
  id: string;
  refreshToken: string | null;
}): Promise<string | null> {
  if (!integration.refreshToken) return null;

  const clientId = process.env.WHOOP_CLIENT_ID;
  const clientSecret = process.env.WHOOP_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const res = await fetch("https://api.prod.whoop.com/oauth/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: decrypt(integration.refreshToken),
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!res.ok) return null;
  const tokens = await res.json();

  await prisma.integration.update({
    where: { id: integration.id },
    data: {
      accessToken: encrypt(tokens.access_token),
      refreshToken: tokens.refresh_token ? encrypt(tokens.refresh_token) : undefined,
      tokenExpiresAt: tokens.expires_in
        ? new Date(Date.now() + tokens.expires_in * 1000)
        : undefined,
    },
  });

  return tokens.access_token as string;
}

export async function POST() {
  const integration = await prisma.integration.findUnique({
    where: { provider: "WHOOP" },
  });

  if (!integration || integration.status !== "CONNECTED" || !integration.accessToken) {
    return NextResponse.json({ error: "WHOOP not connected" }, { status: 400 });
  }

  const logEntry = await prisma.integrationSyncLog.create({
    data: { integrationId: integration.id, status: "running" },
  });

  let token: string;
  try {
    // Refresh if needed
    if (integration.tokenExpiresAt && integration.tokenExpiresAt < new Date()) {
      const newToken = await refreshToken(integration);
      if (!newToken) throw new Error("Token refresh failed");
      token = newToken;
    } else {
      token = decrypt(integration.accessToken);
    }
  } catch (err) {
    await prisma.integrationSyncLog.update({
      where: { id: logEntry.id },
      data: { status: "error", errorMessage: String(err), completedAt: new Date() },
    });
    return NextResponse.json({ error: "Auth failed" }, { status: 401 });
  }

  const headers = { Authorization: `Bearer ${token}` };
  let recordsSynced = 0;

  try {
    // Fetch health metrics from WHOOP mappings
    const healthMetrics = await prisma.metric.findMany({
      where: { dataSource: "WHOOP", externalMetricKey: { not: null } },
    });

    if (healthMetrics.length === 0) {
      await prisma.integrationSyncLog.update({
        where: { id: logEntry.id },
        data: { status: "success", recordsSynced: 0, completedAt: new Date() },
      });
      return NextResponse.json({ synced: 0, message: "No WHOOP metrics mapped" });
    }

    // Fetch recovery
    const recoveryRes = await fetch(
      "https://api.prod.whoop.com/developer/v1/recovery?limit=25",
      { headers }
    );
    if (recoveryRes.ok) {
      const recoveryData = await recoveryRes.json();
      for (const record of (recoveryData.records ?? []) as WhoopRecovery[]) {
        const mappings: Record<string, number> = {
          recovery_score: record.score?.recovery_score,
          hrv: record.score?.hrv_rmssd_milli,
          resting_heart_rate: record.score?.resting_heart_rate,
        };

        for (const metric of healthMetrics) {
          if (metric.externalMetricKey && mappings[metric.externalMetricKey] !== undefined) {
            await prisma.metricEntry.upsert({
              where: {
                id: `whoop_${metric.externalMetricKey}_${record.created_at}`,
              },
              create: {
                id: `whoop_${metric.externalMetricKey}_${record.created_at}`,
                metricId: metric.id,
                value: mappings[metric.externalMetricKey],
                recordedAt: new Date(record.created_at),
                source: "WHOOP",
                rawPayload: record as unknown as Record<string, string>,
              },
              update: { value: mappings[metric.externalMetricKey] },
            });
            recordsSynced++;
          }
        }
      }
    }

    // Fetch sleep
    const sleepRes = await fetch(
      "https://api.prod.whoop.com/developer/v1/activity/sleep?limit=7",
      { headers }
    );
    if (sleepRes.ok) {
      const sleepData = await sleepRes.json();
      for (const record of (sleepData.records ?? []) as WhoopSleep[]) {
        const mappings: Record<string, number> = {
          sleep_performance: record.score?.sleep_performance_percentage,
          sleep_duration: record.score?.total_in_bed_time_milli
            ? record.score.total_in_bed_time_milli / 3600000
            : 0,
        };

        for (const metric of healthMetrics) {
          if (metric.externalMetricKey && mappings[metric.externalMetricKey] !== undefined) {
            await prisma.metricEntry.upsert({
              where: { id: `whoop_${metric.externalMetricKey}_${record.start}` },
              create: {
                id: `whoop_${metric.externalMetricKey}_${record.start}`,
                metricId: metric.id,
                value: mappings[metric.externalMetricKey],
                recordedAt: new Date(record.start),
                source: "WHOOP",
                rawPayload: record as unknown as Record<string, string>,
              },
              update: { value: mappings[metric.externalMetricKey] },
            });
            recordsSynced++;
          }
        }
      }
    }

    // Fetch workouts (strain)
    const workoutRes = await fetch(
      "https://api.prod.whoop.com/developer/v1/activity/workout?limit=7",
      { headers }
    );
    if (workoutRes.ok) {
      const workoutData = await workoutRes.json();
      for (const record of (workoutData.records ?? []) as WhoopWorkout[]) {
        for (const metric of healthMetrics) {
          if (metric.externalMetricKey === "strain") {
            await prisma.metricEntry.upsert({
              where: { id: `whoop_strain_${record.start}` },
              create: {
                id: `whoop_strain_${record.start}`,
                metricId: metric.id,
                value: record.score?.strain ?? 0,
                recordedAt: new Date(record.start),
                source: "WHOOP",
                rawPayload: record as unknown as Record<string, string>,
              },
              update: { value: record.score?.strain ?? 0 },
            });
            recordsSynced++;
          }
        }
      }
    }

    // Update current values for all synced metrics
    await Promise.all(
      healthMetrics.map((m) =>
        prisma.metricEntry
          .findFirst({ where: { metricId: m.id }, orderBy: { recordedAt: "desc" } })
          .then((latest) => {
            if (latest) {
              return prisma.metric.update({
                where: { id: m.id },
                data: { currentValue: latest.value },
              });
            }
          })
      )
    );

    await prisma.integration.update({
      where: { id: integration.id },
      data: { lastSyncAt: new Date() },
    });

    await prisma.integrationSyncLog.update({
      where: { id: logEntry.id },
      data: { status: "success", recordsSynced, completedAt: new Date() },
    });

    return NextResponse.json({ synced: recordsSynced });
  } catch (err) {
    console.error("WHOOP sync error:", err);
    await prisma.integration.update({
      where: { id: integration.id },
      data: { status: "ERROR" },
    });
    await prisma.integrationSyncLog.update({
      where: { id: logEntry.id },
      data: { status: "error", errorMessage: String(err), completedAt: new Date() },
    });
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}
