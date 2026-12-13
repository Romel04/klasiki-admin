"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  PlusSignIcon,
  Clock01Icon,
  PackageIcon,
  Comment01Icon,
  ShoppingCartAdd01Icon,
} from "@hugeicons/core-free-icons";
import { AttentionCard, MiniStat } from "@/components/dashboard/stat-card";
import { OrderStatusChart, type StatusSlice } from "@/components/dashboard/order-status-chart";
import { RecentOrders } from "@/components/dashboard/recent-orders";
import { useOrders } from "@/lib/hooks/use-orders";
import { useDashboardSummary } from "@/lib/hooks/use-dashboard-summary";
import { Button } from "@/components/ui/button";
import { useSessionUser } from "@/lib/hooks/use-session-user";
import { ORDER_STATUSES, type OrderStatus } from "@/types/order";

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

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const user = useSessionUser();
  const { data: orders, isPending: ordersPending } = useOrders();
  // Every number on this page comes from GET /dashboard/summary. The orders
  // list is only used for the "Recent orders" table.
  const { data: summary, isPending, error, refetch } = useDashboardSummary();
  const firstName = user?.name?.split(" ")[0];

  const statusSlices: StatusSlice[] = ORDER_STATUSES.map((s) => ({
    name: s,
    value: summary?.orders.by_status[s] ?? 0,
    color: STATUS_COLORS[s],
  }));
  const threshold = summary?.meta.low_stock_threshold;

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

      {error && !summary ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-card p-5">
          <p className="text-sm text-destructive">{error.message}</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          {/* Needs attention */}
          <section className="space-y-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Needs attention
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <AttentionCard
                label="Pending orders"
                value={summary?.orders.by_status.pending ?? 0}
                hint="Waiting to be confirmed"
                icon={Clock01Icon}
                href="/orders"
                loading={isPending}
              />
              <AttentionCard
                label="Open pre-orders"
                value={summary?.orders.open_preorders ?? 0}
                hint="Still to be fulfilled"
                icon={ShoppingCartAdd01Icon}
                href="/preorders"
                loading={isPending}
              />
              <AttentionCard
                label="Reviews to approve"
                value={summary?.reviews.pending_approval ?? 0}
                hint="Awaiting moderation"
                icon={Comment01Icon}
                href="/reviews"
                loading={isPending}
              />
              <AttentionCard
                label="Low-stock products"
                value={summary?.products.low_stock ?? 0}
                hint={`Low-stock limit: ${threshold}`}
                icon={PackageIcon}
                href="/products?filter=low-stock"
                loading={isPending}
              />
              <AttentionCard
                label="Out-of-stock products"
                value={summary?.products.out_of_stock ?? 0}
                hint="Nothing left to sell"
                icon={PackageIcon}
                href="/products?filter=out-of-stock"
                loading={isPending}
              />
              <AttentionCard
                label="Low-stock colours"
                value={summary?.variants.low_stock ?? 0}
                hint={`${summary?.variants.out_of_stock} out of stock`}
                icon={PackageIcon}
                href="/products"
                loading={isPending}
              />
            </div>
          </section>

          {/* Revenue + status */}
          <section className="grid gap-3 lg:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
              <div className="text-sm font-semibold">Revenue this month</div>
              <div className="text-xs text-muted-foreground">
                Excludes {summary?.meta.revenue_excludes.join(" and ") ?? "..."} orders
              </div>

              <div className="mb-5 mt-3">
                {isPending ? (
                  <div className="h-9 w-44 animate-pulse rounded bg-muted" />
                ) : (
                  <div className="text-3xl font-semibold tracking-tight">
                    {taka(summary?.orders.this_month.revenue ?? 0)}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-border pt-4">
                <MiniStat
                  label="Orders this month"
                  value={String(summary?.orders.this_month.count)}
                  loading={isPending}
                />
                <MiniStat
                  label="Revenue today"
                  value={taka(summary?.orders.today.revenue ?? 0)}
                  loading={isPending}
                />
                <MiniStat label="Orders today" value={String(summary?.orders.today.count)} loading={isPending} />
              </div>

              <div className="mt-5 grid grid-cols-3 gap-4 border-t border-border pt-4">
                <MiniStat
                  label="Active products"
                  value={`${summary?.products.active} of ${summary?.products.total}`}
                  loading={isPending}
                />
                <MiniStat
                  label="Active categories"
                  value={`${summary?.categories.active} of ${summary?.categories.total}`}
                  loading={isPending}
                />
                <MiniStat label="Total reviews" value={String(summary?.reviews.total)} loading={isPending} />
              </div>
            </div>

            <OrderStatusChart data={statusSlices} total={summary?.orders.total ?? 0} loading={isPending} />
          </section>
        </>
      )}

      {/* Recent orders */}
      <RecentOrders orders={orders ?? []} loading={ordersPending} />
    </div>
  );
}