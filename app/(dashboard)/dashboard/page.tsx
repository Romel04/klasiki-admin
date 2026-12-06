"use client";

import { useMemo } from "react";
import { StatCard } from "@/components/dashboard/stat-card";
import { RevenueChart, type RevenuePoint } from "@/components/dashboard/revenue-chart";
import { OrderStatusChart, type StatusSlice } from "@/components/dashboard/order-status-chart";
import { useOrders } from "@/lib/hooks/use-orders";
import { useProducts } from "@/lib/hooks/use-products";
import { useReviews } from "@/lib/hooks/use-reviews";
import { ORDER_STATUSES, type OrderStatus } from "@/types/order";

const LOW_STOCK_THRESHOLD = 5; // matches the "N left" badge on the Products page

const STATUS_COLORS: Record<OrderStatus, string> = {
  delivered: "var(--primary)",
  shipped: "var(--foreground)",
  confirmed: "var(--ring)",
  pending: "var(--muted-foreground)",
  cancelled: "var(--destructive)",
  failed: "var(--border)",
};

const taka = (n: number) => `৳${Math.round(n).toLocaleString()}`;

export default function DashboardPage() {
  const { data: orders, isPending: ordersPending } = useOrders();
  const { data: products, isPending: productsPending } = useProducts();
  const { data: reviews } = useReviews();

  const stats = useMemo(() => {
    const allOrders = orders ?? [];
    const now = new Date();
    const delivered = allOrders.filter((o) => o.status === "delivered");

    const monthOrders = allOrders.filter((o) => {
      const d = new Date(o.createdAt);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });

    // Last 6 months, oldest first. Revenue only counts delivered orders and
    // is grouped by the date the order was placed.
    const revenue: RevenuePoint[] = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const total = delivered
        .filter((o) => {
          const od = new Date(o.createdAt);
          return od.getFullYear() === d.getFullYear() && od.getMonth() === d.getMonth();
        })
        .reduce((sum, o) => sum + o.total, 0);
      return { month: d.toLocaleString("en", { month: "short" }), revenue: total };
    });

    const statusSlices: StatusSlice[] = ORDER_STATUSES.map((s) => ({
      name: s,
      value: allOrders.filter((o) => o.status === s).length,
      color: STATUS_COLORS[s],
    }));

    return {
      revenueTotal: delivered.reduce((sum, o) => sum + o.total, 0),
      deliveredCount: delivered.length,
      itemsSold: delivered.reduce((sum, o) => sum + o.items.reduce((n, i) => n + i.quantity, 0), 0),
      monthOrders: monthOrders.length,
      pending: allOrders.filter((o) => o.status === "pending").length,
      revenue,
      statusSlices,
    };
  }, [orders]);

  // Pre-order products are meant to sit at zero stock, so they don't count as
  // "low". Hidden products are ignored too.
  const lowStock = useMemo(
    () =>
      (products ?? []).filter((p) => p.isActive && !p.isPreorder && p.stockQty < LOW_STOCK_THRESHOLD).length,
    [products],
  );

  const pendingReviews = reviews?.filter((r) => !r.isApproved).length ?? 0;
  const loading = ordersPending || productsPending;
  const v = (value: string) => (loading ? "…" : value);

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Overview</h1>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard
          label="Revenue (delivered)"
          value={v(taka(stats.revenueTotal))}
          hint={loading ? undefined : `${stats.deliveredCount} delivered ${stats.deliveredCount === 1 ? "order" : "orders"}`}
        />
        <StatCard label="Orders (this month)" value={v(String(stats.monthOrders))} />
        <StatCard label="Items sold (delivered)" value={v(String(stats.itemsSold))} />
        <StatCard
          label="Pending orders"
          value={v(String(stats.pending))}
          tone={!loading && stats.pending > 0 ? "warning" : "default"}
          hint="Waiting to be confirmed"
        />
        <StatCard
          label="Low stock"
          value={v(String(lowStock))}
          tone={!loading && lowStock > 0 ? "warning" : "default"}
          hint={`Under ${LOW_STOCK_THRESHOLD} in stock`}
        />
        <StatCard
          label="Reviews to approve"
          value={String(pendingReviews)}
          tone={pendingReviews > 0 ? "warning" : "default"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2">
          <RevenueChart data={stats.revenue} />
        </div>
        <OrderStatusChart data={stats.statusSlices} />
      </div>
    </div>
  );
}