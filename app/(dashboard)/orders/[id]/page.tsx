"use client";

import { use, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  useOrder,
  useUpdateOrderStatus,
  useUpdateOrderAdminNote,
} from "@/lib/hooks/use-orders";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ORDER_STATUSES, type OrderStatus } from "@/types/order";

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: order, isPending, error } = useOrder(id);
  const updateStatus = useUpdateOrderStatus();
  const updateAdminNote = useUpdateOrderAdminNote();

  const [cancelOpen, setCancelOpen] = useState(
    () => searchParams.get("cancel") === "1",
  );
  const [cancellationReason, setCancellationReason] = useState("");
  // Uncontrolled on purpose — an effect that reset controlled state whenever
  // `order.adminNote` loaded/changed would cause an extra render and trip the
  // "no setState in effect" lint rule. `key={order.id}` below remounts the
  // textarea (and resets its defaultValue) if you ever navigate between
  // different orders' detail pages without a full page reload.
  const adminNoteRef = useRef<HTMLTextAreaElement>(null);

  function handleSaveAdminNote() {
    const value = adminNoteRef.current?.value ?? "";
    updateAdminNote.mutate(
      { id, adminNote: value },
      {
        onSuccess: () => toast.success("Admin note saved."),
        onError: () => toast.error("Failed to save admin note."),
      },
    );
  }

  if (isPending)
    return <p className="text-sm text-muted-foreground">Loading order...</p>;
  if (error || !order)
    return <p className="text-sm text-destructive">Failed to load order.</p>;

  function handleStatusChange(status: OrderStatus) {
    if (status === "cancelled") {
      setCancelOpen(true);
      return;
    }
    updateStatus.mutate(
      { id, data: { status } },
      {
        onSuccess: () => toast.success("Order status updated."),
        onError: () => toast.error("Failed to update order status."),
      },
    );
  }

  function handleConfirmCancel() {
    if (!cancellationReason.trim()) return;
    updateStatus.mutate(
      { id, data: { status: "cancelled", cancellationReason } },
      {
        onSuccess: () => {
          toast.success("Order cancelled.");
          setCancelOpen(false);
          router.replace(`/orders/${id}`);
        },
        onError: () => toast.error("Failed to cancel order."),
      },
    );
  }

  const isLocked = order.status === "cancelled" || order.status === "failed";
  const createdLabel = (() => {
    const d = new Date(order.createdAt);
    return Number.isNaN(d.getTime())
      ? order.createdAt
      : d.toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        });
  })();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight">
            Order #{order.id}
          </h1>
          <OrderStatusBadge status={order.status} />
          <span className="text-xs text-muted-foreground">{createdLabel}</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => router.push("/orders")}
        >
          Back to Orders
        </Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <section className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="border-b border-border px-5 py-3.5">
              <h2 className="text-sm font-semibold">Order Items</h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Color</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead className="text-right">Unit</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.productName}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {item.color || "—"}
                    </TableCell>
                    <TableCell className="tabular-nums">{item.quantity}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      ৳{item.unitPrice.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      ৳{item.totalPrice.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex items-center justify-between border-t border-border bg-muted/20 px-5 py-3.5">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="text-lg font-semibold tabular-nums">
                ৳{order.total.toLocaleString()}
              </span>
            </div>
          </section>

          <section className="space-y-4 rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Customer &amp; Shipping</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="text-xs text-muted-foreground">Customer</div>
                <div className="mt-0.5 font-medium">{order.customerName}</div>
                <div className="text-sm text-muted-foreground">
                  {order.customerPhone}
                </div>
                {order.customerEmail && (
                  <div className="text-sm text-muted-foreground">
                    {order.customerEmail}
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Source</div>
                <div className="mt-1">
                  <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize text-foreground">
                    {order.source}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <div className="text-xs text-muted-foreground">
                Shipping Address
              </div>
              <div className="mt-0.5 font-medium">{order.shippingAddress}</div>
              <div className="text-sm text-muted-foreground">
                {[order.thanaName, order.districtName]
                  .filter(Boolean)
                  .join(", ")}
              </div>
            </div>

            {order.billingAddress && (
              <div className="border-t border-border pt-4">
                <div className="text-xs text-muted-foreground">
                  Billing Address
                </div>
                <div className="mt-0.5 font-medium">{order.billingAddress}</div>
              </div>
            )}

            {order.specialNotes && (
              <div className="border-t border-border pt-4">
                <div className="text-xs text-muted-foreground">Notes</div>
                <div className="mt-0.5 text-sm">{order.specialNotes}</div>
              </div>
            )}

            {order.status === "cancelled" && order.cancellationReason && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3">
                <div className="text-xs font-medium text-destructive">
                  Cancellation Reason
                </div>
                <div className="mt-0.5 text-sm text-destructive">
                  {order.cancellationReason}
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <section className="space-y-3 rounded-lg border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Order Status</h2>
              <OrderStatusBadge status={order.status} />
            </div>

            {isLocked ? (
              <p className="text-xs text-muted-foreground">
                Orders marked as{" "}
                <span className="font-medium capitalize">{order.status}</span>{" "}
                are locked and cannot be changed.
              </p>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Update Status
                </Label>
                <Select
                  value={order.status}
                  onValueChange={(val) =>
                    handleStatusChange(val as OrderStatus)
                  }
                  items={ORDER_STATUSES.map((s) => ({ value: s, label: s }))}
                >
                  <SelectTrigger className="w-full capitalize">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {order.status === "delivered" && (
                  <p className="text-[11px] text-muted-foreground">
                    Already delivered — you can still change this (e.g. a color
                    exchange after delivery).
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-lg border border-border bg-card p-5">
            <div>
              <h2 className="text-sm font-semibold">Admin Note</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Only visible here, to admins — never shown to the customer or on
                the storefront.
              </p>
            </div>
            <Textarea
              key={order.id}
              ref={adminNoteRef}
              placeholder="e.g. Fulfilled from the Sept 12 shipment..."
              defaultValue={order.adminNote ?? ""}
              rows={4}
            />
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={updateAdminNote.isPending}
                onClick={handleSaveAdminNote}
              >
                {updateAdminNote.isPending ? "Saving..." : "Save Note"}
              </Button>
            </div>
          </section>
        </div>
      </div>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
            <AlertDialogDescription>
              A cancellation reason is required and will be visible on the
              order.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1 px-4">
            <Label>Reason</Label>
            <Textarea
              placeholder="e.g. Customer requested cancellation, out of stock..."
              value={cancellationReason}
              onChange={(e) => setCancellationReason(e.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updateStatus.isPending}>
              Keep Order
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={updateStatus.isPending || !cancellationReason.trim()}
              onClick={handleConfirmCancel}
            >
              {updateStatus.isPending ? "Cancelling..." : "Cancel Order"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
