import { prisma } from "@/lib/prisma";

/**
 * Keyword → category name. Matched against merchant name / description
 * (case-insensitive substring). Spec: categories start broad/undefined and
 * grow organically, so this only seeds a category the first time a matching
 * transaction is actually seen — nothing is pre-created up front.
 */
const KEYWORD_RULES: { pattern: RegExp; category: string }[] = [
  { pattern: /shell|chevron|exxon|mobil|bp |sunoco|conoco|marathon petro|circle k|speedway/i, category: "Gas" },
  { pattern: /uber|lyft|transit|metro|parking/i, category: "Transportation" },
  { pattern: /whole foods|trader joe|kroger|safeway|grocery|aldi|publix|wegmans/i, category: "Groceries" },
  { pattern: /doordash|grubhub|uber eats|postmates|restaurant|starbucks|mcdonald|chipotle|pizza/i, category: "Dining" },
  { pattern: /netflix|hulu|spotify|disney\+|hbo|apple\.com\/bill|prime video/i, category: "Subscriptions" },
  { pattern: /amazon|target|walmart|best buy/i, category: "Shopping" },
  { pattern: /cvs|walgreens|pharmacy|urgent care|medical|dental/i, category: "Health" },
  { pattern: /gym|fitness|planet fitness|equinox/i, category: "Fitness" },
  { pattern: /rent|electric|water utility|gas utility|comcast|verizon|at&t|internet/i, category: "Bills" },
];

export async function categorizeDescription(
  description: string,
  merchantName?: string | null
): Promise<string | null> {
  const haystack = `${merchantName ?? ""} ${description}`.toLowerCase();
  const rule = KEYWORD_RULES.find((r) => r.pattern.test(haystack));
  return rule?.category ?? null;
}

/** Finds or creates a Category by name and returns its id. */
async function ensureCategory(name: string): Promise<string> {
  const category = await prisma.category.upsert({
    where: { name },
    update: {},
    create: { name },
  });
  return category.id;
}

/**
 * Auto-tags one transaction based on merchant keywords. Never overwrites a
 * category the user manually set (categoryIsManual). Leaves it uncategorized
 * (null) if nothing matches — the user can tag it manually, which then also
 * grows the category list organically.
 */
export async function autoCategorizeTransaction(transactionId: string): Promise<void> {
  const tx = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!tx || tx.categoryIsManual || tx.categoryId) return;

  const categoryName = await categorizeDescription(tx.description, tx.merchantName);
  if (!categoryName) return;

  const categoryId = await ensureCategory(categoryName);
  await prisma.transaction.update({
    where: { id: tx.id },
    data: { categoryId },
  });
}
