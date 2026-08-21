"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { formatCents } from "@/lib/money";
import LogIncomeButton from "@/components/LogIncomeButton";

interface HomeData {
  safeToSpendCents: number;
  bills: {
    onTrack: boolean;
    remainingCents: number;
    shortfallBills: { id: string; name: string }[];
  };
}

export default function Home() {
  const { data, isLoading, mutate } = useSWR<HomeData>("/api/home", fetcher);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-400">
          Safe to spend
        </p>
        <p className="text-6xl font-bold tabular-nums tracking-tight">
          {isLoading ? "—" : formatCents(data?.safeToSpendCents ?? 0)}
        </p>

        <div className="mt-6">
          {isLoading ? null : data?.bills.onTrack ? (
            <div className="flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 text-sm font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              <CheckIcon /> Bills on track
            </div>
          ) : (
            <div className="rounded-2xl bg-amber-100 px-4 py-3 text-sm font-medium text-amber-900 dark:bg-amber-900/30 dark:text-amber-300">
              <div className="mb-1 flex items-center justify-center gap-2 font-semibold">
                <WarnIcon /> Bills not on track
              </div>
              <p>
                {data?.bills.shortfallBills.map((b) => b.name).join(", ")}
                {" — off by "}
                {formatCents(data?.bills.remainingCents ?? 0)}
                {" total"}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="pb-2">
        <LogIncomeButton onLogged={() => mutate()} />
      </div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <path d="M5 12.5 10 17.5 19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WarnIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <path d="M12 4 21.5 20H2.5L12 4Z" strokeLinejoin="round" />
      <path d="M12 10v4.5" strokeLinecap="round" />
      <circle cx="12" cy="17.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
