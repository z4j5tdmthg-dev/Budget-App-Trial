/**
 * Auto-split logic (spec section 2).
 *
 * Every time income is logged, it is applied in order:
 *   1. Bills — up to whatever is still needed to fully fund this cycle's bills.
 *   2. Whatever is left over is divided between Fund and Savings by the
 *      user-set percentage.
 *
 * Pure function so it's trivially testable independent of Prisma/HTTP.
 */
export interface SplitInput {
  incomeCents: number;
  /** How much of this cycle's total bills is still unfunded, >= 0. */
  billsRemainingCents: number;
  fundPercent: number; // 0-100
  savingsPercent: number; // 0-100, fundPercent + savingsPercent should be 100
}

export interface SplitResult {
  billsAllocatedCents: number;
  fundAllocatedCents: number;
  savingsAllocatedCents: number;
}

export function splitIncome(input: SplitInput): SplitResult {
  const { incomeCents, billsRemainingCents, fundPercent, savingsPercent } = input;

  if (incomeCents < 0) {
    throw new Error("incomeCents must be >= 0");
  }

  const billsAllocatedCents = Math.min(
    Math.max(billsRemainingCents, 0),
    incomeCents
  );
  const remainder = incomeCents - billsAllocatedCents;

  const totalPercent = fundPercent + savingsPercent;
  // Guard against a misconfigured split (e.g. both 0) by falling back to
  // sending the whole remainder to Fund rather than losing money to rounding.
  const safeFundPercent = totalPercent > 0 ? fundPercent / totalPercent : 1;

  const fundAllocatedCents = Math.round(remainder * safeFundPercent);
  const savingsAllocatedCents = remainder - fundAllocatedCents;

  return { billsAllocatedCents, fundAllocatedCents, savingsAllocatedCents };
}
