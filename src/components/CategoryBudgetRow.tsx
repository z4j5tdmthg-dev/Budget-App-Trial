"use client";

import { useState } from "react";
import { postJSON } from "@/lib/fetcher";
import { formatCents } from "@/lib/money";

export interface CategoryRowData {
  categoryId: string;
  name: string;
  spentCents: number;
  capCents: number | null;
  overCap: boolean;
  nudge: { suggestedCapCents: number; monthKey: string } | null;
}

export default function CategoryBudgetRow({
  category,
  onChanged,
}: {
  category: CategoryRowData;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [capInput, setCapInput] = useState(
    category.capCents !== null ? String(category.capCents / 100) : ""
  );
  const [saving, setSaving] = useState(false);

  async function saveCap(capDollars: number | null) {
    setSaving(true);
    try {
      await postJSON(`/api/categories/${category.categoryId}/budget`, { capDollars }, "PUT");
      onChanged();
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function dismissNudge() {
    if (!category.nudge) return;
    await postJSON(`/api/categories/${category.categoryId}/nudge-dismiss`, {
      monthKey: category.nudge.monthKey,
    });
    onChanged();
  }

  return (
    <div className="border-b border-zinc-100 py-3 last:border-0 dark:border-zinc-800">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium">{category.name}</p>
          <p className="text-sm text-zinc-500">
            {formatCents(category.spentCents)}
            {category.capCents !== null && (
              <span className={category.overCap ? "text-red-600 dark:text-red-400" : ""}>
                {" "}
                / {formatCents(category.capCents)} cap
              </span>
            )}
          </p>
        </div>

        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
          >
            {category.capCents !== null ? "Edit cap" : "Set cap"}
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <div className="flex items-center rounded-lg border border-zinc-200 px-2 dark:border-zinc-700">
              <span className="text-xs text-zinc-400">$</span>
              <input
                autoFocus
                inputMode="decimal"
                value={capInput}
                onChange={(e) => setCapInput(e.target.value)}
                placeholder="Uncapped"
                className="w-20 bg-transparent py-1 pl-1 text-sm outline-none"
              />
            </div>
            <button
              disabled={saving}
              onClick={() =>
                saveCap(capInput.trim() === "" ? null : Number(capInput))
              }
              className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              Save
            </button>
            <button
              onClick={() => setEditing(false)}
              className="text-xs text-zinc-400"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {category.nudge && (
        <div className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-900/20 dark:text-amber-300">
          <p className="mb-1.5">
            You&apos;ve spent about {formatCents(category.nudge.suggestedCapCents)}/mo on{" "}
            {category.name} for 2 months. Update your{" "}
            {formatCents(category.capCents ?? 0)} cap to match?
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => saveCap(category.nudge!.suggestedCapCents / 100)}
              className="rounded-full bg-amber-600 px-2.5 py-1 font-semibold text-white"
            >
              Update cap
            </button>
            <button onClick={dismissNudge} className="rounded-full px-2.5 py-1 text-amber-700 dark:text-amber-400">
              Not now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
