"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Order } from "@/types/order";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });
}

interface RecentOrdersProps {
  orders: Order[];
  loading?: boolean;
  limit?: number;
}

export function RecentOrders({ orders, loading, limit = 6 }: RecentOrdersProps) {
  const recent = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between px-5 pb-3 pt-5">
        <div>
          <div className="text-sm font-semibold">Recent orders</div>
          <div className="text-xs text-muted-foreground">Latest activity from your store</div>
        </div>
        <Link
          href="/orders"
          className="group inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
        >
          View all
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={14}
            strokeWidth={2}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3 px-5 pb-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      ) : recent.length === 0 ? (
        <div className="px-5 pb-8 pt-4 text-center text-xs text-muted-foreground">
          No orders yet.
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Customer</TableHead>
              <TableHead className="hidden sm:table-cell">Items</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="hidden pr-5 text-right md:table-cell">Placed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recent.map((o) => {
              const qty = o.items.reduce((n, i) => n + i.quantity, 0);
              return (
                <TableRow key={o.id} className="group/row">
                  <TableCell className="pl-5">
                    <Link
                      href={`/orders/${o.id}`}
                      className="font-medium transition-colors hover:text-primary"
                    >
                      {o.customerName}
                    </Link>
                    <div className="text-[11px] text-muted-foreground">{o.districtName}</div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {qty} {qty === 1 ? "item" : "items"}
                  </TableCell>
                  <TableCell>
                    <OrderStatusBadge status={o.status} />
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    ৳{Math.round(o.total).toLocaleString()}
                  </TableCell>
                  <TableCell className="hidden pr-5 text-right text-muted-foreground md:table-cell">
                    {timeAgo(o.createdAt)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}