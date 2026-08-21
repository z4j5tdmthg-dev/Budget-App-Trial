import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toCents } from "@/lib/money";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json().catch(() => null);

  const data: {
    name?: string;
    amountCents?: number;
    dueDay?: number;
    active?: boolean;
  } = {};

  if (body?.name !== undefined) data.name = String(body.name).trim();
  if (body?.amountDollars !== undefined) {
    const amount = Number(body.amountDollars);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "amountDollars must be a positive number" },
        { status: 400 }
      );
    }
    data.amountCents = toCents(amount);
  }
  if (body?.dueDay !== undefined) {
    const dueDay = Number(body.dueDay);
    if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
      return NextResponse.json(
        { error: "dueDay must be an integer 1-31" },
        { status: 400 }
      );
    }
    data.dueDay = dueDay;
  }
  if (body?.active !== undefined) data.active = Boolean(body.active);

  const bill = await prisma.bill.update({ where: { id }, data });
  return NextResponse.json({ bill });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.bill.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
