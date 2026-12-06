"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { usePreorderOrders, usePreorderProductIds } from "@/lib/hooks/use-preorders";
import { useUpdateOrderStatus } from "@/lib/hooks/use-orders";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ORDER_STATUSES, type OrderStatus } from "@/types/order";

export default function PreordersPage() {
  const router = useRouter();
  const { data: preorders, isPending, error } = usePreorderOrders();
  const preorderProductIds = usePreorderProductIds();
  const updateStatus = useUpdateOrderStatus();
  const [showClosed, setShowClosed] = useState(false);

  if (isPending)
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <div className="h-7 w-28 rounded-md bg-muted/70 animate-pulse" />
          <div className="h-3.5 w-72 rounded-full bg-muted/70 animate-pulse" />
        </div>
        <TableSkeleton columns={["w-32", "w-40", "w-20", "w-20", "w-28", "w-12"]} rows={6} />
      </div>
    );
  if (error) return <p className="text-sm text-destructive">Failed to load pre-orders.</p>;

  // Open = still needs action. Delivered / cancelled / failed are done.
  const isClosed = (s: OrderStatus) => s === "delivered" || s === "cancelled" || s === "failed";
  const rows = (preorders ?? [])
    .filter((o) => showClosed || !isClosed(o.status))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const closedCount = (preorders ?? []).filter((o) => isClosed(o.status)).length;

  function handleStatusChange(orderId: string, status: OrderStatus) {
    // Cancelling needs a reason — collected on the order page.
    if (status === "cancelled") {
      router.push(`/orders/${orderId}?cancel=1`);
      return;
    }
    updateStatus.mutate(
      { id: orderId, data: { status } },
      { onError: () => toast.error("Failed to update order status.") },
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Pre-orders</h1>
          <p className="text-sm text-muted-foreground">
            Orders that include a product marked &quot;Allow pre-order&quot;. They are normal orders —
            status changes here update them everywhere. Turn pre-order on or off per product in
            Products.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowClosed((v) => !v)}>
          {showClosed ? "Hide closed" : `Show closed (${closedCount})`}
        </Button>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {(preorders ?? []).length === 0
            ? "No pre-orders yet. They appear here when a customer orders a pre-order product."
            : "No open pre-orders."}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Pre-order items</TableHead>
                <TableHead>District</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((order) => {
                const preorderItems = order.items.filter((i) => preorderProductIds.has(i.productId));
                const otherCount = order.items.length - preorderItems.length;
                return (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div className="font-medium">{order.customerName}</div>
                      <div className="text-xs text-muted-foreground">{order.customerPhone}</div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-sm">
                        {preorderItems.map((i) => (
                          <div key={i.id}>
                            {i.productName}
                            {i.color ? ` (${i.color})` : ""} × {i.quantity}
                          </div>
                        ))}
                        {otherCount > 0 && (
                          <Badge variant="outline">
                            +{otherCount} regular {otherCount === 1 ? "item" : "items"}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{order.districtName}</TableCell>
                    <TableCell>৳{order.total.toLocaleString()}</TableCell>
                    <TableCell>
                      {order.status === "cancelled" ? (
                        <OrderStatusBadge status={order.status} />
                      ) : (
                        <Select
                          value={order.status}
                          onValueChange={(val) => handleStatusChange(order.id, val as OrderStatus)}
                          items={ORDER_STATUSES.map((s) => ({ value: s, label: s }))}
                        >
                          <SelectTrigger className="h-7 w-[130px] text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ORDER_STATUSES.map((s) => (
                              <SelectItem key={s} value={s} className="text-xs capitalize">
                                {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/orders/${order.id}`} className="text-xs underline">
                        View
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}