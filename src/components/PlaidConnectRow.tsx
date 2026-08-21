"use client";

import { useEffect, useState } from "react";
import { usePlaidLink } from "react-plaid-link";
import { postJSON } from "@/lib/fetcher";
import { formatCents } from "@/lib/money";

type Bucket = "FUND" | "BILLS" | "SAVINGS";

interface Account {
  type: Bucket;
  name: string;
  mask: string | null;
  plaidAccountId: string | null;
  currentBalanceCents: number;
  lastSyncedAt: string | null;
}

export default function PlaidConnectRow({
  bucket,
  label,
  account,
  onLinked,
}: {
  bucket: Bucket;
  label: string;
  account: Account | undefined;
  onLinked: () => void;
}) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: async (publicToken, metadata) => {
      try {
        await postJSON(`/api/plaid/exchange/${bucket.toLowerCase()}`, {
          publicToken,
          plaidAccountId: metadata.accounts[0]?.id,
        });
        onLinked();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't link account");
      }
    },
  });

  useEffect(() => {
    if (linkToken && ready) open();
  }, [linkToken, ready, open]);

  async function startLink() {
    setError(null);
    try {
      const { linkToken: token } = await postJSON<{ linkToken: string }>(
        "/api/plaid/link-token",
        { bucket }
      );
      setLinkToken(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Plaid isn't configured");
    }
  }

  const connected = Boolean(account?.plaidAccountId);

  return (
    <div className="flex items-center justify-between border-b border-zinc-100 py-3 last:border-0 dark:border-zinc-800">
      <div>
        <p className="font-medium">{label}</p>
        {connected ? (
          <p className="text-sm text-zinc-500">
            {account!.name}
            {account!.mask ? ` ••${account!.mask}` : ""} · {formatCents(account!.currentBalanceCents)}
          </p>
        ) : (
          <p className="text-sm text-zinc-400">Not connected</p>
        )}
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
      <button
        onClick={startLink}
        className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
      >
        {connected ? "Reconnect" : "Connect"}
      </button>
    </div>
  );
}
