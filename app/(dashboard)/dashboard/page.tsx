"use client";

import { useMemo } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  PlusSignIcon,
  Clock01Icon,
  PackageIcon,
  Comment01Icon,
} from "@hugeicons/core-free-icons";
import { AttentionCard, DeltaBadge, MiniStat } from "@/components/dashboard/stat-card";
import { RevenueChart, type RevenuePoint } from "@/components/dashboard/revenue-chart";
import { OrderStatusChart, type StatusSlice } from "@/components/dashboard/order-status-chart";
import { RecentOrders } from "@/components/dashboard/recent-orders";
import { useOrders } from "@/lib/hooks/use-orders";
import { useProducts } from "@/lib/hooks/use-products";
import { useReviews } from "@/lib/hooks/use-reviews";
import { useSessionUser } from "@/lib/hooks/use-session-user";
import { ORDER_STATUSES, type OrderStatus } from "@/types/order";

const LOW_STOCK_THRESHOLD = 5; // matches the "N left" badge on the Products page

// Distinct colors per status (aligned with the status badges on the Orders page).
const STATUS_COLORS: Record<OrderStatus, string> = {
  delivered: "#059669",
  shipped: "var(--primary)",
  confirmed: "#0284c7",
  pending: "#d97706",
  cancelled: "var(--destructive)",
  failed: "#a8a29e",
};

const taka = (n: number) => `৳${Math.round(n).toLocaleString()}`;

// % change from prev -> cur; null when there's no baseline to compare with.
const pctChange = (cur: number, prev: number) =>
  prev === 0 ? null : ((cur - prev) / prev) * 100;

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const user = useSessionUser();
  const { data: orders, isPending: ordersPending } = useOrders();
  const { data: products, isPending: productsPending } = useProducts();
  const { data: reviews, isPending: reviewsPending } = useReviews();

  const stats = useMemo(() => {
    const allOrders = orders ?? [];
    const now = new Date();
    const delivered = allOrders.filter((o) => o.status === "delivered");

    const inMonth = (iso: string, monthsAgo: number) => {
      const d = new Date(iso);
      const ref = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
      return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
    };

    const monthOrders = allOrders.filter((o) => inMonth(o.createdAt, 0)).length;
    const prevMonthOrders = allOrders.filter((o) => inMonth(o.createdAt, 1)).length;

    // Revenue only counts delivered orders, grouped by the date the order was placed.
    const revenue: RevenuePoint[] = Array.from({ length: 6 }, (_, i) => {
      const monthsAgo = 5 - i;
      const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
      const total = delivered
        .filter((o) => inMonth(o.createdAt, monthsAgo))
        .reduce((sum, o) => sum + o.total, 0);
      return { month: d.toLocaleString("en", { month: "short" }), revenue: total };
    });

    const statusSlices: StatusSlice[] = ORDER_STATUSES.map((s) => ({
      name: s,
      value: allOrders.filter((o) => o.status === s).length,
      color: STATUS_COLORS[s],
    }));

    const revenueTotal = delivered.reduce((sum, o) => sum + o.total, 0);

    return {
      revenueTotal,
      revenueDelta: pctChange(revenue[5].revenue, revenue[4].revenue),
      deliveredCount: delivered.length,
      avgOrder: delivered.length ? revenueTotal / delivered.length : 0,
      itemsSold: delivered.reduce((sum, o) => sum + o.items.reduce((n, i) => n + i.quantity, 0), 0),
      monthOrders,
      ordersDelta: pctChange(monthOrders, prevMonthOrders),
      pending: allOrders.filter((o) => o.status === "pending").length,
      revenue,
      statusSlices,
    };
  }, [orders]);

  // Pre-order products are meant to sit at zero stock, so they don't count as
  // "low". Hidden products are ignored too.
  const lowStock = useMemo(
    () =>
      (products ?? []).filter((p) => p.isActive && !p.isPreorder && p.stockQty < LOW_STOCK_THRESHOLD)
        .length,
    [products],
  );

  const pendingReviews = reviews?.filter((r) => !r.isApproved).length ?? 0;
  const loading = ordersPending || productsPending;
  const firstName = user?.name?.split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight" suppressHydrationWarning>
            {greeting()}
            {firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground" suppressHydrationWarning>
            {new Date().toLocaleDateString("en", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <Link
          href="/orders/new"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none active:translate-y-px"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2} />
          New order
        </Link>
      </div>

      {/* Needs attention */}
      <section className="space-y-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Needs attention
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <AttentionCard
            label="Pending orders"
            value={stats.pending}
            hint="Waiting to be confirmed"
            icon={Clock01Icon}
            href="/orders"
            loading={ordersPending}
          />
          <AttentionCard
            label="Low stock"
            value={lowStock}
            hint={`Under ${LOW_STOCK_THRESHOLD} in stock`}
            icon={PackageIcon}
            href="/products?filter=low-stock"
            loading={productsPending}
          />
          <AttentionCard
            label="Reviews to approve"
            value={pendingReviews}
            hint="Awaiting moderation"
            icon={Comment01Icon}
            href="/reviews"
            loading={reviewsPending}
          />
        </div>
      </section>

      {/* Revenue + status */}
      <section className="grid gap-3 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-sm font-semibold">Revenue</div>
              <div className="text-xs text-muted-foreground">Delivered orders · last 6 months</div>
            </div>
            {!loading && <DeltaBadge value={stats.revenueDelta} />}
          </div>

          <div className="mb-4 mt-3">
            {loading ? (
              <div className="h-9 w-44 animate-pulse rounded bg-muted" />
            ) : (
              <div className="text-3xl font-semibold tracking-tight">{taka(stats.revenueTotal)}</div>
            )}
          </div>

          <RevenueChart data={stats.revenue} loading={loading} />

          <div className="mt-5 grid grid-cols-3 gap-4 border-t border-border pt-4">
            <MiniStat
              label="Orders this month"
              value={String(stats.monthOrders)}
              delta={stats.ordersDelta}
              loading={loading}
            />
            <MiniStat label="Items sold" value={String(stats.itemsSold)} loading={loading} />
            <MiniStat label="Avg. order" value={taka(stats.avgOrder)} loading={loading} />
          </div>
        </div>

        <OrderStatusChart data={stats.statusSlices} loading={ordersPending} />
      </section>

      {/* Recent orders */}
      <RecentOrders orders={orders ?? []} loading={ordersPending} />
    </div>
  );
}