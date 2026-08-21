import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const config = await prisma.splitConfig.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", fundPercent: 60, savingsPercent: 40 },
  });
  return NextResponse.json({ config });
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => null);
  const fundPercent = Number(body?.fundPercent);
  const savingsPercent = Number(body?.savingsPercent);

  if (
    !Number.isFinite(fundPercent) ||
    !Number.isFinite(savingsPercent) ||
    fundPercent < 0 ||
    savingsPercent < 0 ||
    fundPercent + savingsPercent !== 100
  ) {
    return NextResponse.json(
      { error: "fundPercent and savingsPercent must be non-negative and sum to 100" },
      { status: 400 }
    );
  }

  const config = await prisma.splitConfig.upsert({
    where: { id: "singleton" },
    update: { fundPercent, savingsPercent },
    create: { id: "singleton", fundPercent, savingsPercent },
  });

  return NextResponse.json({ config });
}
