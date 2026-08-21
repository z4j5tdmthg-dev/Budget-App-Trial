"use client";

import { useState } from "react";
import useSWR from "swr";
import { fetcher, postJSON } from "@/lib/fetcher";
import { formatCents } from "@/lib/money";

interface Bill {
  id: string;
  name: string;
  amountCents: number;
  dueDay: number;
  active: boolean;
}

export default function BillsEditor() {
  const { data, mutate } = useSWR<{ bills: Bill[] }>("/api/bills", fetcher);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [error, setError] = useState<string | null>(null);

  const bills = data?.bills ?? [];
  const total = bills.filter((b) => b.active).reduce((sum, b) => sum + b.amountCents, 0);

  async function addBill(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await postJSON("/api/bills", {
        name,
        amountDollars: Number(amount),
        dueDay: Number(dueDay),
      });
      setName("");
      setAmount("");
      setDueDay("");
      setAdding(false);
      mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add bill");
    }
  }

  async function removeBill(id: string) {
    await fetch(`/api/bills/${id}`, { method: "DELETE" });
    mutate();
  }

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold text-zinc-500">Bills</h2>
        <span className="text-xs text-zinc-400">{formatCents(total)}/mo</span>
      </div>
      <div className="rounded-2xl bg-white px-4 dark:bg-zinc-900">
        {bills.map((bill) => (
          <div
            key={bill.id}
            className="flex items-center justify-between border-b border-zinc-100 py-3 last:border-0 dark:border-zinc-800"
          >
            <div>
              <p className="font-medium">{bill.name}</p>
              <p className="text-xs text-zinc-400">Due day {bill.dueDay}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm tabular-nums">{formatCents(bill.amountCents)}</span>
              <button
                onClick={() => removeBill(bill.id)}
                className="text-xs text-zinc-400 hover:text-red-600"
                aria-label={`Remove ${bill.name}`}
              >
                ✕
              </button>
            </div>
          </div>
        ))}

        {bills.length === 0 && !adding && (
          <p className="py-3 text-sm text-zinc-400">No bills yet.</p>
        )}

        {adding ? (
          <form onSubmit={addBill} className="space-y-2 py-3">
            <input
              autoFocus
              placeholder="Bill name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-sm outline-none dark:border-zinc-700"
            />
            <div className="flex gap-2">
              <input
                inputMode="decimal"
                placeholder="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-1/2 rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-sm outline-none dark:border-zinc-700"
              />
              <input
                inputMode="numeric"
                placeholder="Due day (1-31)"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-1/2 rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-sm outline-none dark:border-zinc-700"
              />
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="rounded-lg px-3 py-1.5 text-sm text-zinc-500"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="w-full py-3 text-left text-sm font-medium text-emerald-600"
          >
            + Add a bill
          </button>
        )}
      </div>
    </div>
  );
}
