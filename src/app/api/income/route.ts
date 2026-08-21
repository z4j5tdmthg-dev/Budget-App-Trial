import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { splitIncome } from "@/lib/split";
import { currentCycleKey, getBillsCycleState } from "@/lib/bills";
import { toCents } from "@/lib/money";

export async function GET() {
  const logs = await prisma.incomeLog.findMany({
    orderBy: { loggedAt: "desc" },
    take: 20,
  });
  return NextResponse.json({ logs });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const amount = Number(body?.amountDollars);

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "amountDollars must be a positive number" },
      { status: 400 }
    );
  }

  const incomeCents = toCents(amount);
  const splitConfig = await prisma.splitConfig.findUniqueOrThrow({
    where: { id: "singleton" },
  });
  const cycle = await getBillsCycleState();

  const split = splitIncome({
    incomeCents,
    billsRemainingCents: cycle.remainingCents,
    fundPercent: splitConfig.fundPercent,
    savingsPercent: splitConfig.savingsPercent,
  });

  const [incomeLog] = await prisma.$transaction([
    prisma.incomeLog.create({
      data: {
        amountCents: incomeCents,
        cycleKey: currentCycleKey(),
        billsAllocatedCents: split.billsAllocatedCents,
        fundAllocatedCents: split.fundAllocatedCents,
        savingsAllocatedCents: split.savingsAllocatedCents,
      },
    }),
    prisma.account.update({
      where: { type: "BILLS" },
      data: { currentBalanceCents: { increment: split.billsAllocatedCents } },
    }),
    prisma.account.update({
      where: { type: "FUND" },
      data: { currentBalanceCents: { increment: split.fundAllocatedCents } },
    }),
    prisma.account.update({
      where: { type: "SAVINGS" },
      data: { currentBalanceCents: { increment: split.savingsAllocatedCents } },
    }),
  ]);

  return NextResponse.json({ incomeLog, split }, { status: 201 });
}
