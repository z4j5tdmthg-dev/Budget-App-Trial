"use client";

import { useState } from "react";
import useSWR from "swr";
import { fetcher, postJSON } from "@/lib/fetcher";

interface SplitConfig {
  fundPercent: number;
  savingsPercent: number;
}

export default function SplitPercentEditor() {
  const { data, mutate } = useSWR<{ config: SplitConfig }>("/api/settings/split", fetcher);
  const [loadedConfig, setLoadedConfig] = useState<SplitConfig | null>(null);
  const [fundPercent, setFundPercent] = useState(60);
  const [saving, setSaving] = useState(false);

  // Sync local slider state the first time server data arrives (or changes
  // from elsewhere) — done during render, not an effect, per React docs.
  if (data?.config && data.config !== loadedConfig) {
    setLoadedConfig(data.config);
    setFundPercent(data.config.fundPercent);
  }

  async function save(value: number) {
    setSaving(true);
    try {
      await postJSON(
        "/api/settings/split",
        { fundPercent: value, savingsPercent: 100 - value },
        "PUT"
      );
      mutate();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h2 className="mb-1 text-sm font-semibold text-zinc-500">
        Fund / Savings split
      </h2>
      <p className="mb-3 text-xs text-zinc-400">
        Applied to whatever&apos;s left after bills are fully funded for the cycle.
      </p>
      <div className="rounded-2xl bg-white p-4 dark:bg-zinc-900">
        <div className="mb-3 flex justify-between text-sm font-semibold">
          <span>Fund {fundPercent}%</span>
          <span>Savings {100 - fundPercent}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={fundPercent}
          onChange={(e) => setFundPercent(Number(e.target.value))}
          onMouseUp={() => save(fundPercent)}
          onTouchEnd={() => save(fundPercent)}
          className="w-full accent-emerald-600"
        />
        {saving && <p className="mt-1 text-xs text-zinc-400">Saving…</p>}
      </div>
    </div>
  );
}
