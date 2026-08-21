import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPlaidClient, isPlaidConfigured } from "@/lib/plaid";
import { categorizeDescription } from "@/lib/categorize";

/** Pulls fresh balances + new transactions for every linked account. */
export async function POST() {
  if (!isPlaidConfigured()) {
    return NextResponse.json(
      { error: "Plaid is not configured. Set PLAID_CLIENT_ID and PLAID_SECRET." },
      { status: 501 }
    );
  }

  const client = getPlaidClient();
  const accounts = await prisma.account.findMany({
    where: { plaidItemId: { not: null } },
  });

  const itemIds = [...new Set(accounts.map((a) => a.plaidItemId!))];
  const items = await prisma.plaidItem.findMany({ where: { itemId: { in: itemIds } } });

  let transactionsAdded = 0;

  for (const item of items) {
    // Balances
    const balancesResponse = await client.accountsBalanceGet({
      access_token: item.accessToken,
    });
    for (const plaidAccount of balancesResponse.data.accounts) {
      const localAccount = accounts.find((a) => a.plaidAccountId === plaidAccount.account_id);
      if (!localAccount) continue;
      await prisma.account.update({
        where: { id: localAccount.id },
        data: {
          currentBalanceCents: Math.round((plaidAccount.balances.current ?? 0) * 100),
          availableBalanceCents:
            plaidAccount.balances.available == null
              ? null
              : Math.round(plaidAccount.balances.available * 100),
          lastSyncedAt: new Date(),
        },
      });
    }

    // Transactions (cursor-based incremental sync)
    let cursor = item.cursor ?? undefined;
    let hasMore = true;
    while (hasMore) {
      const syncResponse = await client.transactionsSync({
        access_token: item.accessToken,
        cursor,
      });
      const { added, modified, removed, next_cursor, has_more } = syncResponse.data;

      for (const plaidTx of [...added, ...modified]) {
        const localAccount = accounts.find((a) => a.plaidAccountId === plaidTx.account_id);
        if (!localAccount) continue;

        const category = await categorizeDescription(plaidTx.name, plaidTx.merchant_name);
        const categoryRecord = category
          ? await prisma.category.upsert({
              where: { name: category },
              update: {},
              create: { name: category },
            })
          : null;

        const existing = await prisma.transaction.findUnique({
          where: { plaidTransactionId: plaidTx.transaction_id },
        });

        await prisma.transaction.upsert({
          where: { plaidTransactionId: plaidTx.transaction_id },
          update: {
            merchantName: plaidTx.merchant_name,
            description: plaidTx.name,
            amountCents: Math.round(plaidTx.amount * 100),
            date: new Date(plaidTx.date),
            pending: plaidTx.pending,
            ...(existing?.categoryIsManual ? {} : { categoryId: categoryRecord?.id ?? null }),
          },
          create: {
            plaidTransactionId: plaidTx.transaction_id,
            accountId: localAccount.id,
            merchantName: plaidTx.merchant_name,
            description: plaidTx.name,
            amountCents: Math.round(plaidTx.amount * 100),
            date: new Date(plaidTx.date),
            pending: plaidTx.pending,
            categoryId: categoryRecord?.id,
          },
        });
        if (!existing) transactionsAdded += 1;
      }

      for (const removedTx of removed) {
        await prisma.transaction
          .delete({ where: { plaidTransactionId: removedTx.transaction_id } })
          .catch(() => undefined);
      }

      cursor = next_cursor;
      hasMore = has_more;
    }

    await prisma.plaidItem.update({ where: { id: item.id }, data: { cursor } });
  }

  return NextResponse.json({ ok: true, transactionsAdded });
}
