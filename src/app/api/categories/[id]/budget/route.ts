import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toCents } from "@/lib/money";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json().catch(() => null);

  // capDollars: null/undefined clears the cap (category stays uncapped/open).
  const capCents =
    body?.capDollars === null || body?.capDollars === undefined
      ? null
      : toCents(Number(body.capDollars));

  if (capCents !== null && (!Number.isFinite(capCents) || capCents <= 0)) {
    return NextResponse.json(
      { error: "capDollars must be a positive number or null" },
      { status: 400 }
    );
  }

  const budget = await prisma.categoryBudget.upsert({
    where: { categoryId: id },
    update: { capCents },
    create: { categoryId: id, capCents },
  });

  return NextResponse.json({ budget });
}
