import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBillsCycleState } from "@/lib/bills";

export async function GET() {
  const [fundAccount, bills] = await Promise.all([
    prisma.account.findUnique({ where: { type: "FUND" } }),
    getBillsCycleState(),
  ]);

  const safeToSpendCents = fundAccount?.currentBalanceCents ?? 0;

  return NextResponse.json({
    safeToSpendCents,
    fundAccount,
    bills,
  });
}
