import type { OrderStatus } from "@/types/order";

const LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  failed: "Failed",
};

const STYLES: Record<OrderStatus, { pill: string; dot: string }> = {
  pending: {
    pill: "border-amber-500/40 bg-amber-500/20 text-amber-900",
    dot: "bg-amber-600",
  },
  confirmed: {
    pill: "border-sky-500/40 bg-sky-500/20 text-sky-900",
    dot: "bg-sky-600",
  },
  shipped: {
    pill: "border-primary/45 bg-primary/20 text-primary",
    dot: "bg-primary",
  },
  delivered: {
    pill: "border-emerald-600/40 bg-emerald-500/20 text-emerald-900",
    dot: "bg-emerald-600",
  },
  cancelled: {
    pill: "border-destructive/40 bg-destructive/18 text-destructive",
    dot: "bg-destructive",
  },
  failed: {
    pill: "border-rose-600/45 bg-rose-500/22 text-rose-900",
    dot: "bg-rose-600",
  },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const style = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.pill}`}
    >
      <span className={`size-1.5 rounded-full ${style.dot}`} />
      {LABELS[status]}
    </span>
  );
}