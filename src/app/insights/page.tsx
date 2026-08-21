"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { formatCents } from "@/lib/money";
import CategoryPieChart from "@/components/CategoryPieChart";
import CategoryBudgetRow, { type CategoryRowData } from "@/components/CategoryBudgetRow";
import TransactionList from "@/components/TransactionList";

interface InsightsData {
  month: string;
  totalSpentCents: number;
  categories: CategoryRowData[];
}

export default function InsightsPage() {
  const { data, isLoading, mutate } = useSWR<InsightsData>("/api/insights", fetcher);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold">Insights</h1>
        <p className="text-sm text-zinc-500">
          {isLoading
            ? "Loading…"
            : `${formatCents(data?.totalSpentCents ?? 0)} spent this month from Fund`}
        </p>
      </div>

      {!isLoading && data && data.categories.length > 0 && (
        <CategoryPieChart categories={data.categories} />
      )}

      {!isLoading && data && data.categories.length === 0 && (
        <p className="rounded-2xl bg-white px-4 py-6 text-center text-sm text-zinc-500 dark:bg-zinc-900">
          No categorized Fund spending yet this month.
        </p>
      )}

      {data && data.categories.length > 0 && (
        <div>
          <h2 className="mb-1 text-sm font-semibold text-zinc-500">By category</h2>
          <div className="rounded-2xl bg-white px-4 dark:bg-zinc-900">
            {data.categories.map((c) => (
              <CategoryBudgetRow key={c.categoryId} category={c} onChanged={() => mutate()} />
            ))}
          </div>
        </div>
      )}

      <TransactionList />
    </div>
  );
}
