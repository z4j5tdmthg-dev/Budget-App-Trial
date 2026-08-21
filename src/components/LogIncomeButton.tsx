"use client";

import { useState } from "react";
import { postJSON } from "@/lib/fetcher";
import { formatCents } from "@/lib/money";

interface IncomeSplit {
  billsAllocatedCents: number;
  fundAllocatedCents: number;
  savingsAllocatedCents: number;
}

export default function LogIncomeButton({ onLogged }: { onLogged: () => void }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IncomeSplit | null>(null);

  function reset() {
    setAmount("");
    setError(null);
    setResult(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountDollars = Number(amount);
    if (!Number.isFinite(amountDollars) || amountDollars <= 0) {
      setError("Enter an amount greater than $0");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { split } = await postJSON<{ split: IncomeSplit }>("/api/income", {
        amountDollars,
      });
      setResult(split);
      onLogged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="w-full rounded-2xl bg-emerald-600 py-4 text-center text-base font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 active:bg-emerald-800"
      >
        Log Income
      </button>

      {open && (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40 sm:items-center">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] shadow-xl dark:bg-zinc-900 sm:rounded-3xl">
            {!result ? (
              <form onSubmit={handleSubmit}>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Log income</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      reset();
                    }}
                    className="text-sm text-zinc-500"
                  >
                    Cancel
                  </button>
                </div>
                <label className="mb-1 block text-sm text-zinc-500">Amount</label>
                <div className="mb-3 flex items-center rounded-xl border border-zinc-200 px-3 dark:border-zinc-700">
                  <span className="text-2xl text-zinc-400">$</span>
                  <input
                    autoFocus
                    inputMode="decimal"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-transparent py-3 pl-2 text-2xl outline-none"
                  />
                </div>
                {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white disabled:opacity-50"
                >
                  {submitting ? "Splitting..." : "Add"}
                </button>
              </form>
            ) : (
              <div>
                <h2 className="mb-4 text-lg font-semibold">Here&apos;s where it went</h2>
                <div className="space-y-3">
                  <SplitRow label="Bills" cents={result.billsAllocatedCents} />
                  <SplitRow label="Fund" cents={result.fundAllocatedCents} />
                  <SplitRow label="Savings" cents={result.savingsAllocatedCents} />
                </div>
                <button
                  onClick={() => {
                    setOpen(false);
                    reset();
                  }}
                  className="mt-6 w-full rounded-xl bg-zinc-900 py-3 font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function SplitRow({ label, cents }: { label: string; cents: number }) {
  if (cents === 0) return null;
  return (
    <div className="flex items-center justify-between rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-800">
      <span className="text-zinc-600 dark:text-zinc-300">{label}</span>
      <span className="font-semibold">{formatCents(cents)}</span>
    </div>
  );
}
