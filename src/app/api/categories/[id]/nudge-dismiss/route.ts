import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { monthKey } from "@/lib/insights";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const month = body?.monthKey ?? monthKey(new Date());

  const dismissal = await prisma.nudgeDismissal.upsert({
    where: { categoryId_monthKey: { categoryId: id, monthKey: month } },
    update: {},
    create: { categoryId: id, monthKey: month },
  });

  return NextResponse.json({ dismissal });
}
