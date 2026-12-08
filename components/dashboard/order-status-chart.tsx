"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export interface StatusSlice {
  name: string;
  value: number;
  color: string;
}

export function OrderStatusChart({ data, loading }: { data: StatusSlice[]; loading?: boolean }) {
  const slices = data.filter((d) => d.value > 0);
  const total = slices.reduce((sum, s) => sum + s.value, 0);

  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-card p-5">
      <div className="text-sm font-semibold">Order status</div>
      <div className="text-xs text-muted-foreground">All orders, by current status</div>

      {loading ? (
        <div className="mx-auto mt-4 size-44 animate-pulse rounded-full bg-muted/60" />
      ) : slices.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-10 text-xs text-muted-foreground">
          No orders yet.
        </div>
      ) : (
        <>
          <div className="relative mx-auto mt-4 h-44 w-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={slices.length > 1 ? 3 : 0}
                  cornerRadius={4}
                  stroke="none"
                >
                  {slices.map((s) => (
                    <Cell key={s.name} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                    borderRadius: 10,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold leading-none">{total}</span>
              <span className="mt-1 text-[11px] text-muted-foreground">orders</span>
            </div>
          </div>

          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            {slices.map((s) => (
              <li key={s.name} className="flex items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span className="capitalize">{s.name}</span>
                <span className="ml-auto font-medium tabular-nums">{s.value}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}