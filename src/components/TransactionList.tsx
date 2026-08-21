"use client";

import { useState } from "react";
import useSWR from "swr";
import { fetcher, postJSON } from "@/lib/fetcher";
import { formatCents } from "@/lib/money";

interface Transaction {
  id: string;
  description: string;
  merchantName: string | null;
  amountCents: number;
  date: string;
  category: { id: string; name: string } | null;
}

export default function TransactionList() {
  const { data, mutate } = useSWR<{ transactions: Transaction[] }>(
    "/api/transactions?accountType=FUND",
    fetcher
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryInput, setCategoryInput] = useState("");

  const transactions = (data?.transactions ?? []).filter((t) => t.amountCents > 0).slice(0, 15);

  async function saveCategory(id: string) {
    if (!categoryInput.trim()) return;
    await postJSON(`/api/transactions/${id}`, { categoryName: categoryInput.trim() }, "PATCH");
    setEditingId(null);
    setCategoryInput("");
    mutate();
  }

  if (transactions.length === 0) return null;

  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold text-zinc-500">Recent spending</h2>
      <div className="rounded-2xl bg-white dark:bg-zinc-900">
        {transactions.map((tx) => (
          <div
            key={tx.id}
            className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 last:border-0 dark:border-zinc-800"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{tx.merchantName ?? tx.description}</p>
              <p className="text-xs text-zinc-400">
                {new Date(tx.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm tabular-nums">{formatCents(tx.amountCents)}</span>
              {editingId === tx.id ? (
                <div className="flex items-center gap-1">
                  <input
                    autoFocus
                    value={categoryInput}
                    onChange={(e) => setCategoryInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveCategory(tx.id)}
                    placeholder="Category"
                    className="w-24 rounded-lg border border-zinc-200 bg-transparent px-2 py-1 text-xs outline-none dark:border-zinc-700"
                  />
                  <button
                    onClick={() => saveCategory(tx.id)}
                    className="text-xs font-semibold text-emerald-600"
                  >
                    ✓
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setEditingId(tx.id);
                    setCategoryInput(tx.category?.name ?? "");
                  }}
                  className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  {tx.category?.name ?? "Uncategorized"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
