import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toCents } from "@/lib/money";

export async function GET() {
  const bills = await prisma.bill.findMany({ orderBy: { dueDay: "asc" } });
  return NextResponse.json({ bills });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const amount = Number(body?.amountDollars);
  const dueDay = Number(body?.dueDay);

  if (!name) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "amountDollars must be a positive number" },
      { status: 400 }
    );
  }
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
    return NextResponse.json(
      { error: "dueDay must be an integer 1-31" },
      { status: 400 }
    );
  }

  const bill = await prisma.bill.create({
    data: { name, amountCents: toCents(amount), dueDay },
  });

  return NextResponse.json({ bill }, { status: 201 });
}
