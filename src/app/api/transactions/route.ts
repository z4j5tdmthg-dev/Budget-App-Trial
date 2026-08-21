import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const accountType = searchParams.get("accountType"); // FUND | BILLS | SAVINGS
  const categoryId = searchParams.get("categoryId");

  const transactions = await prisma.transaction.findMany({
    where: {
      ...(accountType ? { account: { type: accountType as "FUND" | "BILLS" | "SAVINGS" } } : {}),
      ...(categoryId ? { categoryId } : {}),
    },
    include: { category: true, account: true },
    orderBy: { date: "desc" },
    take: 200,
  });

  return NextResponse.json({ transactions });
}
