import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { autoCategorizeTransaction } from "@/lib/categorize";

/**
 * Populates realistic-looking sample data (bills, transactions, a budget cap
 * already 2 months over) so the app can be demoed/reviewed without a real
 * Plaid connection. Disabled in production.
 */
export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "not available in production" }, { status: 403 });
  }

  const fundAccount = await prisma.account.findUniqueOrThrow({ where: { type: "FUND" } });

  const existingBills = await prisma.bill.count();
  if (existingBills === 0) {
    await prisma.bill.createMany({
      data: [
        { name: "Rent", amountCents: 120000, dueDay: 1 },
        { name: "Electric", amountCents: 8000, dueDay: 12 },
        { name: "Phone", amountCents: 6000, dueDay: 15 },
        { name: "Car insurance", amountCents: 9500, dueDay: 20 },
      ],
    });
  }

  const now = new Date();
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const sample: { day: number; desc: string; merchant: string; dollars: number }[] = [
    { day: 3, desc: "SHELL OIL", merchant: "Shell", dollars: 42 },
    { day: 5, desc: "WHOLE FOODS MKT", merchant: "Whole Foods", dollars: 88.5 },
    { day: 7, desc: "NETFLIX.COM", merchant: "Netflix", dollars: 15.49 },
    { day: 9, desc: "CHIPOTLE 04821", merchant: "Chipotle", dollars: 12.75 },
    { day: 14, desc: "SHELL OIL", merchant: "Shell", dollars: 38 },
    { day: 18, desc: "UBER TRIP", merchant: "Uber", dollars: 22.1 },
    { day: 22, desc: "AMAZON.COM", merchant: "Amazon", dollars: 54.2 },
    { day: 26, desc: "SHELL OIL", merchant: "Shell", dollars: 45 },
  ];

  const createdIds: string[] = [];
  for (const month of [lastMonth, thisMonth]) {
    for (const s of sample) {
      const date = new Date(month.getFullYear(), month.getMonth(), s.day);
      const tx = await prisma.transaction.create({
        data: {
          accountId: fundAccount.id,
          merchantName: s.merchant,
          description: s.desc,
          amountCents: Math.round(s.dollars * 100),
          date,
        },
      });
      createdIds.push(tx.id);
    }
  }

  for (const id of createdIds) {
    await autoCategorizeTransaction(id);
  }

  // Set a Gas cap of $50/mo — the sample data spends ~$125/mo, so this
  // demonstrates the 2-consecutive-month "raise your cap?" nudge.
  const gasCategory = await prisma.category.findUnique({ where: { name: "Gas" } });
  if (gasCategory) {
    await prisma.categoryBudget.upsert({
      where: { categoryId: gasCategory.id },
      update: { capCents: 5000 },
      create: { categoryId: gasCategory.id, capCents: 5000 },
    });
  }

  await prisma.account.update({
    where: { type: "FUND" },
    data: { currentBalanceCents: { increment: 42000 } },
  });

  return NextResponse.json({ ok: true, transactionsCreated: createdIds.length });
}
