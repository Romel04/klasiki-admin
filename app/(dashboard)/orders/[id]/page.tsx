"use client";

import { use, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft02Icon,
  Call02Icon,
  Copy01Icon,
  Tick02Icon,
  Cancel01Icon,
  ArrowRight02Icon,
  Location01Icon,
  Mail01Icon,
  UserIcon,
  WhatsappIcon,
} from "@hugeicons/core-free-icons";
import {
  useOrder,
  useUpdateOrderStatus,
  useUpdateOrderAdminNote,
} from "@/lib/hooks/use-orders";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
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
import { cn } from "@/lib/utils";

const FLOW: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];

const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  pending: { status: "confirmed", label: "Confirm order" },
  confirmed: { status: "shipped", label: "Mark as shipped" },
  shipped: { status: "delivered", label: "Mark as delivered" },
};

const taka = (n: number) => `৳${n.toLocaleString()}`;

// Bangladesh numbers: 01XXXXXXXXX -> 8801XXXXXXXXX for wa.me links.
function whatsappLink(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `88${digits}`;
  return `https://wa.me/${digits}`;
}

function copy(text: string, label: string) {
  navigator.clipboard
    .writeText(text)
    .then(() => toast.success(`${label} copied.`))
    .catch(() => toast.error("Couldn't copy to clipboard."));
}

function SectionCard({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3.5">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function ProgressTracker({ status }: { status: OrderStatus }) {
  const stopped = status === "cancelled" || status === "failed";
  const current = FLOW.indexOf(status);

  return (
    <div className="rounded-xl border border-border bg-card px-5 py-5">
      <ol className="flex items-start">
        {FLOW.map((step, i) => {
          const done = !stopped && i < current;
          const active = !stopped && i === current;
          const isLast = i === FLOW.length - 1;
          return (
            <li key={step} className={cn("flex items-start", !isLast && "flex-1")}>
              <div className="flex flex-col items-center gap-2">
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors",
                    done && "border-primary bg-primary text-primary-foreground",
                    active && "border-primary bg-primary/10 text-primary ring-4 ring-primary/15",
                    !done && !active && "border-border bg-muted/50 text-muted-foreground",
                  )}
                >
                  {done ? <HugeiconsIcon icon={Tick02Icon} size={15} strokeWidth={2.2} /> : i + 1}
                </span>
                <span
                  className={cn(
                    "text-[11px] font-medium capitalize",
                    done || active ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {step}
                </span>
              </div>
              {!isLast && (
                <span
                  className={cn(
                    "mx-2 mt-4 h-0.5 flex-1 rounded-full transition-colors",
                    done ? "bg-primary" : "bg-border",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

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
    return (
      <div className="space-y-5">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-24 animate-pulse rounded-xl bg-muted/60" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-72 animate-pulse rounded-xl bg-muted/60 lg:col-span-7" />
          <div className="h-72 animate-pulse rounded-xl bg-muted/60 lg:col-span-5" />
        </div>
      </div>
    );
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
  const next = NEXT_STEP[order.status];
  const itemsSubtotal = order.items.reduce((sum, i) => sum + i.totalPrice, 0);
  const otherCharges = order.total - itemsSubtotal;
  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0);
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
  const location = [order.thanaName, order.districtName].filter(Boolean).join(", ");

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => router.push("/orders")}
          className="group inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <HugeiconsIcon
            icon={ArrowLeft02Icon}
            size={15}
            strokeWidth={1.8}
            className="transition-transform group-hover:-translate-x-0.5"
          />
          Back to orders
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-xl font-semibold tracking-tight">Order #{order.id}</h1>
            <OrderStatusBadge status={order.status} />
            <span className="text-xs text-muted-foreground">{createdLabel}</span>
          </div>

          {!isLocked && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                disabled={updateStatus.isPending}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:opacity-50"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={1.8} />
                Cancel order
              </button>
              {next && (
                <button
                  type="button"
                  onClick={() => handleStatusChange(next.status)}
                  disabled={updateStatus.isPending}
                  className="group inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none active:translate-y-px disabled:opacity-60"
                >
                  {updateStatus.isPending ? "Updating..." : next.label}
                  {!updateStatus.isPending && (
                    <HugeiconsIcon
                      icon={ArrowRight02Icon}
                      size={15}
                      strokeWidth={1.8}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Progress / stopped banner */}
      {isLocked ? (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-5 py-4">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={2} />
          </span>
          <div>
            <div className="text-sm font-semibold capitalize text-destructive">
              Order {order.status}
            </div>
            <div className="mt-0.5 text-sm text-destructive/90">
              {order.status === "cancelled" && order.cancellationReason
                ? order.cancellationReason
                : "This order is locked and can no longer be changed."}
            </div>
          </div>
        </div>
      ) : (
        <ProgressTracker status={order.status} />
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left */}
        <div className="space-y-5 lg:col-span-7">
          <SectionCard
            title="Items"
            action={
              <span className="text-xs text-muted-foreground">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
            }
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Product</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead className="text-right">Unit</TableHead>
                  <TableHead className="pr-5 text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="pl-5">
                      <div className="font-medium">{item.productName}</div>
                      {item.color && (
                        <span className="mt-1 inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {item.color}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">×{item.quantity}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {taka(item.unitPrice)}
                    </TableCell>
                    <TableCell className="pr-5 text-right font-medium tabular-nums">
                      {taka(item.totalPrice)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="space-y-2 border-t border-border bg-muted/20 px-5 py-4 text-sm">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Items subtotal</span>
                <span className="tabular-nums">{taka(itemsSubtotal)}</span>
              </div>
              {otherCharges !== 0 && (
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Delivery &amp; adjustments</span>
                  <span className="tabular-nums">
                    {otherCharges > 0 ? "+" : "−"}
                    {taka(Math.abs(otherCharges))}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="font-medium">Total</span>
                <span className="text-xl font-semibold tabular-nums">{taka(order.total)}</span>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Customer & shipping">
            <div className="space-y-5 p-5">
              {/* Customer */}
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.6} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{order.customerName}</div>
                  <div className="text-sm text-muted-foreground">{order.customerPhone}</div>
                  {order.customerEmail && (
                    <div className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <HugeiconsIcon icon={Mail01Icon} size={13} strokeWidth={1.6} />
                      <span className="truncate">{order.customerEmail}</span>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={`tel:${order.customerPhone}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-primary/5"
                    >
                      <HugeiconsIcon icon={Call02Icon} size={14} strokeWidth={1.7} />
                      Call
                    </a>
                    <a
                      href={whatsappLink(order.customerPhone)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium transition-colors hover:border-emerald-600/40 hover:bg-emerald-500/10 hover:text-emerald-800"
                    >
                      <HugeiconsIcon icon={WhatsappIcon} size={14} strokeWidth={1.7} />
                      WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => copy(order.customerPhone, "Phone number")}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-primary/5"
                    >
                      <HugeiconsIcon icon={Copy01Icon} size={14} strokeWidth={1.7} />
                      Copy number
                    </button>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                  via {order.source}
                </span>
              </div>

              {/* Shipping */}
              <div className="flex items-start gap-3 border-t border-border pt-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <HugeiconsIcon icon={Location01Icon} size={18} strokeWidth={1.6} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Shipping address
                  </div>
                  <div className="mt-1 font-medium">{order.shippingAddress}</div>
                  {location && <div className="text-sm text-muted-foreground">{location}</div>}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copy([order.shippingAddress, location].filter(Boolean).join(", "), "Address")
                  }
                  aria-label="Copy address"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <HugeiconsIcon icon={Copy01Icon} size={15} strokeWidth={1.7} />
                </button>
              </div>

              {order.billingAddress && (
                <div className="border-t border-border pt-5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Billing address
                  </div>
                  <div className="mt-1 text-sm">{order.billingAddress}</div>
                </div>
              )}

              {order.specialNotes && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/[0.07] p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                    Customer notes
                  </div>
                  <div className="mt-1 text-sm">{order.specialNotes}</div>
                </div>
              )}
            </div>
          </SectionCard>
        </div>

        {/* Right */}
        <div className="space-y-5 lg:col-span-5">
          <SectionCard title="Status">
            <div className="space-y-3 p-5">
              {isLocked ? (
                <p className="text-xs text-muted-foreground">
                  Orders marked as{" "}
                  <span className="font-medium capitalize">{order.status}</span> are locked and
                  cannot be changed.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Set status manually</Label>
                  <Select
                    value={order.status}
                    onValueChange={(val) => handleStatusChange(val as OrderStatus)}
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
                      Already delivered — you can still change this (e.g. a color exchange after
                      delivery).
                    </p>
                  )}
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Admin note">
            <div className="space-y-3 p-5">
              <p className="text-xs text-muted-foreground">
                Only visible here, to admins — never shown to the customer or on the storefront.
              </p>
              <Textarea
                key={order.id}
                ref={adminNoteRef}
                placeholder="e.g. Fulfilled from the Sept 12 shipment..."
                defaultValue={order.adminNote ?? ""}
                rows={4}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={updateAdminNote.isPending}
                  onClick={handleSaveAdminNote}
                  className="inline-flex h-8 items-center rounded-lg border border-border bg-card px-3 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:opacity-50"
                >
                  {updateAdminNote.isPending ? "Saving..." : "Save note"}
                </button>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
            <AlertDialogDescription>
              A cancellation reason is required and will be visible on the order.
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
            <AlertDialogCancel disabled={updateStatus.isPending}>Keep Order</AlertDialogCancel>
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