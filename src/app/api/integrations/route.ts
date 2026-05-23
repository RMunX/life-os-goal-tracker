import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const integrations = await prisma.integration.findMany({
      include: {
        syncLogs: {
          orderBy: { startedAt: "desc" },
          take: 10,
        },
      },
    });

    // Strip tokens from response
    const safe = integrations.map(({ accessToken: _a, refreshToken: _r, ...rest }) => rest);

    return NextResponse.json(safe);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch integrations" }, { status: 500 });
  }
}
