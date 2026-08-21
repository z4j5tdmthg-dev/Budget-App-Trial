import { prisma } from "@/lib/prisma";

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthRange(key: string): { start: Date; end: Date } {
  const [year, month] = key.split("-").map(Number);
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  return { start, end };
}

function shiftMonthKey(key: string, delta: number): string {
  const [year, month] = key.split("-").map(Number);
  const d = new Date(year, month - 1 + delta, 1);
  return monthKey(d);
}

export interface CategorySpend {
  categoryId: string;
  name: string;
  spentCents: number;
  capCents: number | null;
  overCap: boolean;
  /** Present when this category has gone over its cap for 2 consecutive
   * months (this one and the prior one), suggesting a cap raise. */
  nudge: { suggestedCapCents: number; monthKey: string } | null;
}

/**
 * Per-category spend for a given month, pulled from Fund-account spending
 * transactions only (spec section 6: "pulled from Fund account activity").
 * Includes the 2-consecutive-month over-cap nudge (spec section 6).
 */
export async function getCategorySpendForMonth(
  targetMonthKey: string = monthKey(new Date())
): Promise<CategorySpend[]> {
  const fundAccount = await prisma.account.findUnique({ where: { type: "FUND" } });
  if (!fundAccount) return [];

  const { start, end } = monthRange(targetMonthKey);
  const prevMonthKey = shiftMonthKey(targetMonthKey, -1);
  const prevRange = monthRange(prevMonthKey);

  const [categories, currentTx, prevTx, dismissals] = await Promise.all([
    prisma.category.findMany({ include: { budget: true } }),
    prisma.transaction.findMany({
      where: {
        accountId: fundAccount.id,
        date: { gte: start, lt: end },
        amountCents: { gt: 0 }, // spend only, not inflows
      },
    }),
    prisma.transaction.findMany({
      where: {
        accountId: fundAccount.id,
        date: { gte: prevRange.start, lt: prevRange.end },
        amountCents: { gt: 0 },
      },
    }),
    prisma.nudgeDismissal.findMany({ where: { monthKey: targetMonthKey } }),
  ]);

  const dismissedCategoryIds = new Set(dismissals.map((d) => d.categoryId));

  const currentTotals = new Map<string, number>();
  for (const tx of currentTx) {
    if (!tx.categoryId) continue;
    currentTotals.set(tx.categoryId, (currentTotals.get(tx.categoryId) ?? 0) + tx.amountCents);
  }

  const prevTotals = new Map<string, number>();
  for (const tx of prevTx) {
    if (!tx.categoryId) continue;
    prevTotals.set(tx.categoryId, (prevTotals.get(tx.categoryId) ?? 0) + tx.amountCents);
  }

  return categories
    .filter((c) => currentTotals.has(c.id))
    .map((c) => {
      const spentCents = currentTotals.get(c.id) ?? 0;
      const capCents = c.budget?.capCents ?? null;
      const overCap = capCents !== null && spentCents > capCents;

      const prevSpentCents = prevTotals.get(c.id) ?? 0;
      const overCapLastMonth = capCents !== null && prevSpentCents > capCents;

      const nudge =
        overCap && overCapLastMonth && !dismissedCategoryIds.has(c.id)
          ? {
              suggestedCapCents: Math.round((spentCents + prevSpentCents) / 2),
              monthKey: targetMonthKey,
            }
          : null;

      return {
        categoryId: c.id,
        name: c.name,
        spentCents,
        capCents,
        overCap,
        nudge,
      };
    })
    .sort((a, b) => b.spentCents - a.spentCents);
}
