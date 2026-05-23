import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { UpdateSettingsSchema } from "@/lib/validation";

export async function GET() {
  try {
    const settings = await prisma.settings.upsert({
      where: { id: "singleton" },
      create: { id: "singleton" },
      update: {},
    });
    return NextResponse.json(settings);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const data = UpdateSettingsSchema.parse(body);

    const { categoryWeights, ...rest } = data;
    const prismaData = {
      ...rest,
      ...(categoryWeights !== undefined && { categoryWeights: categoryWeights as unknown as Record<string, string> }),
    };

    const settings = await prisma.settings.upsert({
      where: { id: "singleton" },
      create: { id: "singleton", ...prismaData },
      update: prismaData,
    });

    return NextResponse.json(settings);
  } catch (err: unknown) {
    if (err && typeof err === "object" && "errors" in err) {
      return NextResponse.json({ error: "Validation failed", details: (err as { errors: unknown }).errors }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
