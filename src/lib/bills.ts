import { prisma } from "@/lib/prisma";

/** Bill-funding cycle = calendar month, e.g. "2026-08". */
export function currentCycleKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export interface BillsCycleState {
  cycleKey: string;
  totalBillsCents: number;
  fundedThisCycleCents: number;
  remainingCents: number;
  onTrack: boolean;
  /** Only populated when NOT on track: the bills a due-date-ordered greedy
   * allocation of what's funded so far doesn't fully cover. */
  shortfallBills: { id: string; name: string; amountCents: number }[];
}

/**
 * How much of this cycle's bills are funded, and (if short) which specific
 * bills are affected — per spec section 3, no per-bill dollar breakdown,
 * just a combined shortfall and a name list.
 */
export async function getBillsCycleState(
  now: Date = new Date()
): Promise<BillsCycleState> {
  const cycleKey = currentCycleKey(now);

  const [bills, incomeLogs] = await Promise.all([
    prisma.bill.findMany({
      where: { active: true },
      orderBy: { dueDay: "asc" },
    }),
    prisma.incomeLog.findMany({ where: { cycleKey } }),
  ]);

  const totalBillsCents = bills.reduce((sum, b) => sum + b.amountCents, 0);
  const fundedThisCycleCents = incomeLogs.reduce(
    (sum, log) => sum + log.billsAllocatedCents,
    0
  );
  const remainingCents = Math.max(0, totalBillsCents - fundedThisCycleCents);
  const onTrack = remainingCents === 0;

  const shortfallBills: BillsCycleState["shortfallBills"] = [];
  if (!onTrack) {
    // Walk bills in due-date order, spending down what's funded so far.
    // Whatever isn't fully covered by the time funding runs out is "involved".
    let remainingFunded = fundedThisCycleCents;
    for (const bill of bills) {
      if (remainingFunded >= bill.amountCents) {
        remainingFunded -= bill.amountCents;
      } else {
        shortfallBills.push({
          id: bill.id,
          name: bill.name,
          amountCents: bill.amountCents,
        });
        remainingFunded = 0;
      }
    }
  }

  return {
    cycleKey,
    totalBillsCents,
    fundedThisCycleCents,
    remainingCents,
    onTrack,
    shortfallBills,
  };
}
