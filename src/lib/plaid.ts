import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";

export function isPlaidConfigured(): boolean {
  return Boolean(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET);
}

let client: PlaidApi | null = null;

/** Lazily-constructed Plaid client. Throws if PLAID_CLIENT_ID/SECRET aren't set —
 * callers should check isPlaidConfigured() first and return a friendly error. */
export function getPlaidClient(): PlaidApi {
  if (client) return client;

  if (!isPlaidConfigured()) {
    throw new Error("Plaid is not configured (missing PLAID_CLIENT_ID/PLAID_SECRET)");
  }

  const env = process.env.PLAID_ENV ?? "sandbox";

  const configuration = new Configuration({
    basePath: PlaidEnvironments[env],
    baseOptions: {
      headers: {
        "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID,
        "PLAID-SECRET": process.env.PLAID_SECRET,
      },
    },
  });

  client = new PlaidApi(configuration);
  return client;
}
