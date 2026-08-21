"use client";

import { useState } from "react";
import useSWR from "swr";
import { fetcher, postJSON } from "@/lib/fetcher";
import BillsEditor from "@/components/BillsEditor";
import SplitPercentEditor from "@/components/SplitPercentEditor";
import PlaidConnectRow from "@/components/PlaidConnectRow";

interface Account {
  type: "FUND" | "BILLS" | "SAVINGS";
  name: string;
  mask: string | null;
  plaidAccountId: string | null;
  currentBalanceCents: number;
  lastSyncedAt: string | null;
}

const isDev = process.env.NODE_ENV !== "production";

export default function SettingsPage() {
  const { data, mutate } = useSWR<{ accounts: Account[] }>("/api/accounts", fetcher);
  const [syncing, setSyncing] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const byType = (t: Account["type"]) => data?.accounts.find((a) => a.type === t);

  async function syncNow() {
    setSyncing(true);
    setMessage(null);
    try {
      const res = await postJSON<{ transactionsAdded: number }>("/api/plaid/sync", {});
      setMessage(`Synced — ${res.transactionsAdded} new transaction(s).`);
      mutate();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  async function loadDemoData() {
    setSeeding(true);
    setMessage(null);
    try {
      await postJSON("/api/dev/seed-demo", {});
      setMessage("Demo data loaded.");
      mutate();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Couldn't load demo data");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold">Settings</h1>

      <SplitPercentEditor />

      <BillsEditor />

      <div>
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-zinc-500">Linked accounts</h2>
          <button
            onClick={syncNow}
            disabled={syncing}
            className="text-xs font-medium text-emerald-600 disabled:opacity-50"
          >
            {syncing ? "Syncing…" : "Sync now"}
          </button>
        </div>
        <div className="rounded-2xl bg-white px-4 dark:bg-zinc-900">
          <PlaidConnectRow bucket="FUND" label="Fund" account={byType("FUND")} onLinked={() => mutate()} />
          <PlaidConnectRow bucket="BILLS" label="Bills" account={byType("BILLS")} onLinked={() => mutate()} />
          <PlaidConnectRow
            bucket="SAVINGS"
            label="Savings"
            account={byType("SAVINGS")}
            onLinked={() => mutate()}
          />
        </div>
        {message && <p className="mt-2 text-xs text-zinc-500">{message}</p>}
      </div>

      {isDev && (
        <div>
          <h2 className="mb-1 text-sm font-semibold text-zinc-500">Developer</h2>
          <div className="rounded-2xl bg-white p-4 dark:bg-zinc-900">
            <p className="mb-2 text-xs text-zinc-400">
              No real Plaid connection in this environment? Load sample transactions and bills
              to try the app out.
            </p>
            <button
              onClick={loadDemoData}
              disabled={seeding}
              className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
            >
              {seeding ? "Loading…" : "Load demo data"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
