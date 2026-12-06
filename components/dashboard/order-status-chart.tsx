"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

export interface StatusSlice {
  name: string;
  value: number;
  color: string;
}

export function OrderStatusChart({ data }: { data: StatusSlice[] }) {
  const slices = data.filter((d) => d.value > 0);

  return (
    <div className="bg-card border border-border rounded-md p-4 h-64">
      <div className="text-xs text-muted-foreground mb-2">Order status</div>
      {slices.length === 0 ? (
        <div className="flex h-[85%] items-center justify-center text-xs text-muted-foreground">
          No orders yet.
        </div>
      ) : (
        <div className="flex h-[85%] items-center gap-3">
          <div className="h-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={slices} dataKey="value" nameKey="name" innerRadius={40} outerRadius={65}>
                  {slices.map((s) => (
                    <Cell key={s.name} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                    borderRadius: 6,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-1 text-xs">
            {slices.map((s) => (
              <li key={s.name} className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
                <span className="capitalize">{s.name}</span>
                <span className="text-muted-foreground">{s.value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}