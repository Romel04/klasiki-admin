"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useOrders, useUpdateOrderStatus } from "@/lib/hooks/use-orders";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { Badge } from "@/components/ui/badge";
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
import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { ORDER_STATUSES, type OrderStatus } from "@/types/order";

export default function OrdersPage() {
  const router = useRouter();
  const { data: orders, isPending, error } = useOrders();
  const updateStatus = useUpdateOrderStatus();
  const preorderProductIds = usePreorderProductIds();
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");

  const shown = useMemo(
    () =>
      [...(orders ?? [])]
        .filter((o) => statusFilter === "all" || o.status === statusFilter)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [orders, statusFilter],
  );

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <Link href="/orders/new">
          <Button>
            <HugeiconsIcon icon={PlusSignIcon} className="size-4" />
            Add Order
          </Button>
        </Link>
      </div>

      <div className="flex items-center gap-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | OrderStatus)}
          aria-label="Filter by status"
          className="h-9 rounded-md border border-input bg-input/20 px-2 text-sm capitalize outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
        >
          <option value="all">All statuses</option>
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground">
          {shown.length} of {orders?.length ?? 0}
        </span>
      </div>

      <div className="bg-card border border-border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>District</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((order) => (
              <TableRow key={order.id}>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-1.5 font-medium">
                    {order.customerName}
                    {isPreorderOrder(order, preorderProductIds) && <Badge variant="secondary">Pre-order</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {order.customerPhone}
                  </div>
                </TableCell>
                <TableCell>{order.districtName}</TableCell>
                <TableCell className="capitalize">{order.source}</TableCell>
                <TableCell>৳{order.total.toLocaleString()}</TableCell>
                <TableCell>
                  {order.status === "cancelled" ? (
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
                      <SelectTrigger className="h-7 w-[130px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ORDER_STATUSES.map((s) => (
                          <SelectItem
                            key={s}
                            value={s}
                            className="text-xs capitalize"
                          >
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Link
                    href={`/orders/${order.id}`}
                    className="text-xs underline"
                  >
                    View
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}