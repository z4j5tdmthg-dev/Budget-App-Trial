"use client";

import { PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { formatCents } from "@/lib/money";

const SERIES_VARS = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--series-5)",
  "var(--series-6)",
];
const OTHER_VAR = "var(--series-other)";
const MAX_SLICES = 6;

export interface Slice {
  name: string;
  spentCents: number;
}

export default function CategoryPieChart({ categories }: { categories: Slice[] }) {
  if (categories.length === 0) return null;

  const sorted = [...categories].sort((a, b) => b.spentCents - a.spentCents);
  const top = sorted.slice(0, MAX_SLICES);
  const rest = sorted.slice(MAX_SLICES);
  const otherTotal = rest.reduce((sum, c) => sum + c.spentCents, 0);

  const data = [
    ...top.map((c) => ({ name: c.name, value: c.spentCents })),
    ...(otherTotal > 0 ? [{ name: "Other", value: otherTotal }] : []),
  ];

  if (data.length < 2) {
    // A single-slice "pie" is just a stat — show the number instead.
    return (
      <div className="flex flex-col items-center justify-center gap-1 py-8">
        <p className="text-sm text-zinc-500">{data[0].name}</p>
        <p className="text-3xl font-bold tabular-nums">{formatCents(data[0].value)}</p>
      </div>
    );
  }

  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <PieChart width={280} height={280} className="mx-auto">
      <Pie
        data={data}
        dataKey="value"
        nameKey="name"
        cx="50%"
        cy="50%"
        outerRadius={110}
        strokeWidth={2}
        stroke="var(--background)"
        label={({ value, cx, cy, midAngle, outerRadius: r }) => {
          const pct = (value as number) / total;
          if (pct < 0.08) return null; // selective labels only — skip slivers
          const RAD = Math.PI / 180;
          const radius = (r as number) + 18;
          const angle = midAngle ?? 0;
          const x = (cx as number) + radius * Math.cos(-angle * RAD);
          const y = (cy as number) + radius * Math.sin(-angle * RAD);
          return (
            <text
              x={x}
              y={y}
              textAnchor={x > (cx as number) ? "start" : "end"}
              dominantBaseline="central"
              className="fill-zinc-500 text-xs dark:fill-zinc-400"
            >
              {Math.round(pct * 100)}%
            </text>
          );
        }}
        labelLine={false}
      >
        {data.map((entry, i) => (
          <Cell
            key={entry.name}
            fill={i < top.length ? SERIES_VARS[i % SERIES_VARS.length] : OTHER_VAR}
          />
        ))}
      </Pie>
      <Tooltip
        formatter={(value) => formatCents(Number(value))}
        contentStyle={{
          borderRadius: 12,
          border: "1px solid var(--series-other)",
          fontSize: 13,
        }}
      />
      <Legend
        verticalAlign="bottom"
        height={data.length > 4 ? 48 : 24}
        wrapperStyle={{ fontSize: 12 }}
      />
    </PieChart>
  );
}
