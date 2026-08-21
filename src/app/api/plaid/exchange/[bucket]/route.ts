import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPlaidClient, isPlaidConfigured } from "@/lib/plaid";

const BUCKETS = ["FUND", "BILLS", "SAVINGS"] as const;
type Bucket = (typeof BUCKETS)[number];

/** Exchanges a Plaid Link public_token and wires the chosen Plaid account
 * up to one of the app's three fixed buckets (Fund/Bills/Savings). */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ bucket: string }> }
) {
  if (!isPlaidConfigured()) {
    return NextResponse.json(
      { error: "Plaid is not configured. Set PLAID_CLIENT_ID and PLAID_SECRET." },
      { status: 501 }
    );
  }

  const { bucket: bucketParam } = await params;
  const bucket = bucketParam.toUpperCase() as Bucket;
  if (!BUCKETS.includes(bucket)) {
    return NextResponse.json({ error: "invalid bucket" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const publicToken = String(body?.publicToken ?? "");
  // Optional: which Plaid account (if the item has several) maps to this bucket.
  const requestedAccountId = body?.plaidAccountId as string | undefined;

  if (!publicToken) {
    return NextResponse.json({ error: "publicToken is required" }, { status: 400 });
  }

  const client = getPlaidClient();
  const exchange = await client.itemPublicTokenExchange({ public_token: publicToken });
  const accessToken = exchange.data.access_token;
  const itemId = exchange.data.item_id;

  const accountsResponse = await client.accountsGet({ access_token: accessToken });
  const plaidAccounts = accountsResponse.data.accounts;
  const chosen =
    plaidAccounts.find((a) => a.account_id === requestedAccountId) ?? plaidAccounts[0];

  if (!chosen) {
    return NextResponse.json({ error: "No accounts returned by Plaid" }, { status: 502 });
  }

  await prisma.plaidItem.upsert({
    where: { itemId },
    update: { accessToken },
    create: {
      itemId,
      accessToken,
      institutionName: accountsResponse.data.item.institution_id ?? undefined,
    },
  });

  const account = await prisma.account.update({
    where: { type: bucket },
    data: {
      plaidAccountId: chosen.account_id,
      plaidItemId: itemId,
      name: chosen.name,
      mask: chosen.mask,
      currentBalanceCents: Math.round((chosen.balances.current ?? 0) * 100),
      availableBalanceCents:
        chosen.balances.available == null
          ? null
          : Math.round(chosen.balances.available * 100),
      lastSyncedAt: new Date(),
    },
  });

  return NextResponse.json({ account });
}
