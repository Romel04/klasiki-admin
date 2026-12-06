"use client";

import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";

export interface RevenuePoint {
  month: string;
  revenue: number;
}

export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  const isEmpty = data.every((d) => d.revenue === 0);

  return (
    <div className="bg-card border border-border rounded-md p-4 h-64">
      <div className="text-xs text-muted-foreground mb-2">Delivered revenue by month (৳)</div>
      {isEmpty ? (
        <div className="flex h-[85%] items-center justify-center text-xs text-muted-foreground">
          No delivered orders in the last 6 months yet.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="85%">
          <BarChart data={data}>
            <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
            <YAxis
              tick={{ fontSize: 11 }}
              stroke="var(--muted-foreground)"
              tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
            />
            <Tooltip
              formatter={(value) => [`৳${Number(value).toLocaleString()}`, "Revenue"]}
              contentStyle={{
                backgroundColor: "var(--card)",
                border: "1px solid var(--border)",
                fontSize: 12,
                borderRadius: 6,
              }}
            />
            <Bar dataKey="revenue" fill="var(--primary)" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}