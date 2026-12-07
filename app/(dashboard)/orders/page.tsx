"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useOrders, useUpdateOrderStatus } from "@/lib/hooks/use-orders";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { isPreorderOrder, usePreorderProductIds } from "@/lib/hooks/use-preorders";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  PlusSignIcon,
  Search01Icon,
  ArrowRight01Icon,
  ClipboardIcon,
  Clock01Icon,
  PackageIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import {
  ORDER_SOURCES,
  ORDER_STATUSES,
  type OrderSource,
  type OrderStatus,
} from "@/types/order";

type SortKey = "newest" | "oldest" | "total-desc" | "total-asc";

const selectClass =
  "h-9 rounded-md border border-input bg-card px-2.5 text-sm capitalize outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

const STATUS_DOT: Record<OrderStatus, string> = {
  pending: "bg-amber-600",
  confirmed: "bg-sky-600",
  shipped: "bg-primary",
  delivered: "bg-emerald-600",
  cancelled: "bg-destructive",
  failed: "bg-rose-600",
};

const STATUS_TRIGGER: Record<OrderStatus, string> = {
  pending: "border-amber-500/40 bg-amber-500/18 text-amber-900",
  confirmed: "border-sky-500/40 bg-sky-500/18 text-sky-900",
  shipped: "border-primary/45 bg-primary/18 text-primary",
  delivered: "border-emerald-600/40 bg-emerald-500/18 text-emerald-900",
  cancelled: "border-destructive/40 bg-destructive/18 text-destructive",
  failed: "border-rose-600/45 bg-rose-500/20 text-rose-900",
};

const STATUS_PILL_ACTIVE: Record<OrderStatus, string> = {
  pending: "border-amber-500/45 bg-amber-500/20 text-amber-900",
  confirmed: "border-sky-500/45 bg-sky-500/20 text-sky-900",
  shipped: "border-primary/45 bg-primary/20 text-primary",
  delivered: "border-emerald-600/45 bg-emerald-500/20 text-emerald-900",
  cancelled: "border-destructive/45 bg-destructive/18 text-destructive",
  failed: "border-rose-600/45 bg-rose-500/20 text-rose-900",
};

const SOURCE_STYLE: Record<OrderSource, string> = {
  website: "bg-primary/10 text-primary",
  facebook: "bg-sky-500/12 text-sky-800",
  whatsapp: "bg-emerald-500/12 text-emerald-800",
  phone: "bg-amber-500/12 text-amber-800",
  other: "bg-muted text-muted-foreground",
};

function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function OrdersPage() {
  const router = useRouter();
  const { data: orders, isPending, error } = useOrders();
  const updateStatus = useUpdateOrderStatus();
  const preorderProductIds = usePreorderProductIds();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | OrderSource>("all");
  const [sort, setSort] = useState<SortKey>("newest");

  const stats = useMemo(() => {
    const list = orders ?? [];
    const counts: Record<OrderStatus, number> = {
      pending: 0,
      confirmed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      failed: 0,
    };
    let deliveredRevenue = 0;
    let pendingValue = 0;
    for (const o of list) {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
      if (o.status === "delivered") deliveredRevenue += o.total;
      if (o.status === "pending") pendingValue += o.total;
    }
    return { total: list.length, counts, deliveredRevenue, pendingValue };
  }, [orders]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...(orders ?? [])]
      .filter((o) => {
        if (statusFilter !== "all" && o.status !== statusFilter) return false;
        if (sourceFilter !== "all" && o.source !== sourceFilter) return false;
        if (q) {
          const hay = `${o.id} ${o.customerName} ${o.customerPhone} ${o.districtName} ${o.thanaName ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sort) {
          case "oldest":
            return a.createdAt.localeCompare(b.createdAt);
          case "total-desc":
            return b.total - a.total;
          case "total-asc":
            return a.total - b.total;
          default:
            return b.createdAt.localeCompare(a.createdAt);
        }
      });
  }, [orders, search, statusFilter, sourceFilter, sort]);

  if (isPending)
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-7 w-20 rounded-md bg-muted/70 animate-pulse" />
          <div className="h-9 w-28 rounded-md bg-muted/70 animate-pulse" />
        </div>
        <TableSkeleton
          columns={["w-32", "w-24", "w-20", "w-20", "w-28", "w-12"]}
          rows={6}
        />
      </div>
    );
  if (error)
    return <p className="text-sm text-destructive">Failed to load orders.</p>;

  function handleStatusChange(orderId: string, status: OrderStatus) {
    // Cancelling requires a reason — send them to the detail page for that
    // instead of trying to collect it inline in a table row.
    if (status === "cancelled") {
      router.push(`/orders/${orderId}?cancel=1`);
      return;
    }
    updateStatus.mutate(
      { id: orderId, data: { status } },
      {
        onError: () => toast.error("Failed to update order status."),
      },
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight">Orders</h1>
          <span className="text-xs text-muted-foreground">
            {stats.total} {stats.total === 1 ? "Order" : "Orders"}
          </span>
        </div>
        <Link href="/orders/new">
          <Button size="sm">
            <HugeiconsIcon icon={PlusSignIcon} size={16} />
            Add Order
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`group rounded-lg border bg-card p-4 text-left transition-all hover:border-foreground/30 hover:shadow-xs ${
            statusFilter === "all"
              ? "border-foreground/40 ring-1 ring-foreground/15"
              : "border-border"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Total Orders
            </span>
            <span className="flex size-7 items-center justify-center rounded-md bg-muted text-foreground/80">
              <HugeiconsIcon icon={ClipboardIcon} size={15} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
            {stats.total}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {stats.counts.cancelled + stats.counts.failed > 0
              ? `${stats.counts.cancelled + stats.counts.failed} cancelled or failed`
              : "All orders active"}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "pending" ? "all" : "pending"))
          }
          className={`group rounded-lg border bg-card p-4 text-left transition-all hover:border-amber-500/50 hover:shadow-xs ${
            statusFilter === "pending"
              ? "border-amber-500/60 ring-1 ring-amber-500/25"
              : "border-border"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Pending
            </span>
            <span className="flex size-7 items-center justify-center rounded-md bg-amber-500/18 text-amber-800">
              <HugeiconsIcon icon={Clock01Icon} size={15} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-amber-800">
            {stats.counts.pending}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
            {stats.counts.pending > 0
              ? `৳${stats.pendingValue.toLocaleString()} awaiting confirmation`
              : "All caught up"}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "shipped" ? "all" : "shipped"))
          }
          className={`group rounded-lg border bg-card p-4 text-left transition-all hover:border-primary/50 hover:shadow-xs ${
            statusFilter === "shipped"
              ? "border-primary/60 ring-1 ring-primary/25"
              : "border-border"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              In Progress
            </span>
            <span className="flex size-7 items-center justify-center rounded-md bg-primary/15 text-primary">
              <HugeiconsIcon icon={PackageIcon} size={15} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-primary">
            {stats.counts.confirmed + stats.counts.shipped}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
            {stats.counts.confirmed} confirmed · {stats.counts.shipped} shipped
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "delivered" ? "all" : "delivered",
            )
          }
          className={`group rounded-lg border bg-card p-4 text-left transition-all hover:border-emerald-600/50 hover:shadow-xs ${
            statusFilter === "delivered"
              ? "border-emerald-600/60 ring-1 ring-emerald-600/25"
              : "border-border"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Delivered Revenue
            </span>
            <span className="flex size-7 items-center justify-center rounded-md bg-emerald-500/18 text-emerald-800">
              <HugeiconsIcon icon={Tick02Icon} size={15} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-emerald-800">
            ৳{stats.deliveredRevenue.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
            From {stats.counts.delivered}{" "}
            {stats.counts.delivered === 1 ? "delivered order" : "delivered orders"}
          </p>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-60">
          <HugeiconsIcon
            icon={Search01Icon}
            size={15}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, phone, #id"
            className="h-9 bg-card pl-8"
          />
        </div>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as "all" | OrderSource)}
          aria-label="Filter by source"
          className={selectClass}
        >
          <option value="all">All sources</option>
          {ORDER_SOURCES.map((src) => (
            <option key={src} value={src}>
              {src}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          aria-label="Sort orders"
          className={selectClass}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="total-desc">Total: high to low</option>
          <option value="total-asc">Total: low to high</option>
        </select>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`h-7 rounded-full border px-3 text-xs font-medium transition-colors ${
              statusFilter === "all"
                ? "border-foreground/40 bg-card text-foreground shadow-2xs"
                : "border-transparent bg-muted/80 text-muted-foreground hover:bg-muted"
            }`}
          >
            All ({stats.total})
          </button>
          {ORDER_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter((prev) => (prev === st ? "all" : st))}
              className={`h-7 rounded-full border px-3 text-xs font-medium capitalize transition-colors ${
                statusFilter === st
                  ? STATUS_PILL_ACTIVE[st]
                  : "border-transparent bg-muted/80 text-muted-foreground hover:bg-muted"
              }`}
            >
              {st} ({stats.counts[st]})
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No orders match your current filters.
                </TableCell>
              </TableRow>
            ) : (
              shown.map((order) => {
                const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
                return (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/orders/${order.id}`}
                          className="font-mono text-xs font-semibold hover:underline"
                        >
                          #{order.id}
                        </Link>
                        {isPreorderOrder(order, preorderProductIds) && (
                          <Badge variant="secondary">Pre-order</Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatOrderDate(order.createdAt)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{order.customerName}</div>
                      <div className="text-xs text-muted-foreground">
                        {order.customerPhone}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{order.districtName}</div>
                      {order.thanaName && (
                        <div className="text-xs text-muted-foreground">
                          {order.thanaName}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          SOURCE_STYLE[order.source] ?? SOURCE_STYLE.other
                        }`}
                      >
                        {order.source}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {itemCount > 0 ? `${itemCount} ${itemCount === 1 ? "item" : "items"}` : "—"}
                    </TableCell>
                    <TableCell className="font-medium tabular-nums">
                      ৳{order.total.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {order.status === "cancelled" || order.status === "failed" ? (
                        <OrderStatusBadge status={order.status} />
                      ) : (
                        <Select
                          value={order.status}
                          onValueChange={(val) =>
                            handleStatusChange(order.id, val as OrderStatus)
                          }
                          items={ORDER_STATUSES.map((s) => ({
                            value: s,
                            label: s,
                          }))}
                        >
                          <SelectTrigger
                            className={`h-7 w-[136px] text-xs font-medium capitalize ${STATUS_TRIGGER[order.status]}`}
                          >
                            <span className="flex items-center gap-1.5">
                              <span
                                className={`size-1.5 rounded-full ${STATUS_DOT[order.status]}`}
                              />
                              <SelectValue />
                            </span>
                          </SelectTrigger>
                          <SelectContent>
                            {ORDER_STATUSES.map((s) => (
                              <SelectItem
                                key={s}
                                value={s}
                                className="text-xs capitalize"
                              >
                                <span className="flex items-center gap-1.5">
                                  <span
                                    className={`size-1.5 rounded-full ${STATUS_DOT[s]}`}
                                  />
                                  <span>{s}</span>
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/orders/${order.id}`}>
                        <Button size="xs" variant="outline">
                          View
                          <HugeiconsIcon icon={ArrowRight01Icon} size={13} />
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}