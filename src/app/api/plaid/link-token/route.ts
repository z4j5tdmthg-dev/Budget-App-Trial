import { NextResponse } from "next/server";
import { CountryCode, Products } from "plaid";
import { getPlaidClient, isPlaidConfigured } from "@/lib/plaid";

export async function POST(request: Request) {
  if (!isPlaidConfigured()) {
    return NextResponse.json(
      { error: "Plaid is not configured. Set PLAID_CLIENT_ID and PLAID_SECRET." },
      { status: 501 }
    );
  }

  const body = await request.json().catch(() => null);
  const bucket = String(body?.bucket ?? "");
  if (!["FUND", "BILLS", "SAVINGS"].includes(bucket)) {
    return NextResponse.json(
      { error: "bucket must be one of FUND, BILLS, SAVINGS" },
      { status: 400 }
    );
  }

  const client = getPlaidClient();
  const response = await client.linkTokenCreate({
    user: { client_user_id: `budget-app-${bucket.toLowerCase()}` },
    client_name: "Personal Budget",
    products: [Products.Transactions],
    country_codes: [CountryCode.Us],
    language: "en",
  });

  return NextResponse.json({ linkToken: response.data.link_token });
}
