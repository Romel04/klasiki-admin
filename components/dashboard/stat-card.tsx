import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  ArrowDownRight01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

type IconType = Parameters<typeof HugeiconsIcon>[0]["icon"];

interface AttentionCardProps {
  label: string;
  value: number;
  hint: string;
  icon: IconType;
  href: string;
  loading?: boolean;
}

/** Clickable "needs attention" card. Amber when count > 0, calm when 0. */
export function AttentionCard({
  label,
  value,
  hint,
  icon,
  href,
  loading,
}: AttentionCardProps) {
  const active = !loading && value > 0;

  return (
    <Link
      href={href}
      className={cn(
        "group relative flex items-center gap-4 overflow-hidden rounded-xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none",
        active
          ? "border-amber-500/30 bg-amber-500/[0.06] hover:border-amber-500/50"
          : "border-border bg-card hover:border-primary/40",
      )}
    >
      <div
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-lg",
          active
            ? "bg-amber-500/15 text-amber-700"
            : "bg-muted text-muted-foreground",
        )}
      >
        <HugeiconsIcon icon={icon} size={21} strokeWidth={1.6} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-muted-foreground">{label}</div>
        <div className="mt-0.5 flex items-baseline gap-2">
          {loading ? (
            <div className="h-7 w-10 animate-pulse rounded bg-muted" />
          ) : (
            <span
              className={cn(
                "text-2xl font-semibold leading-none tracking-tight",
                active && "text-amber-800",
              )}
            >
              {value}
            </span>
          )}
          <span className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
            {!loading && !active && (
              <HugeiconsIcon
                icon={Tick02Icon}
                size={12}
                strokeWidth={2}
                className="text-emerald-600"
              />
            )}
            {!loading && !active ? "All clear" : hint}
          </span>
        </div>
      </div>

      <HugeiconsIcon
        icon={ArrowRight01Icon}
        size={16}
        strokeWidth={1.8}
        className="shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
      />
    </Link>
  );
}

/** Small "+12.4%" pill. Renders nothing when there's nothing to compare to. */
export function DeltaBadge({
  value,
  suffix = "vs last month",
}: {
  value: number | null;
  suffix?: string;
}) {
  if (value === null || !Number.isFinite(value)) return null;
  const up = value >= 0;

  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span
        className={cn(
          "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-medium",
          up ? "bg-emerald-500/15 text-emerald-800" : "bg-destructive/12 text-destructive",
        )}
      >
        <HugeiconsIcon
          icon={up ? ArrowUpRight01Icon : ArrowDownRight01Icon}
          size={13}
          strokeWidth={2}
        />
        {Math.abs(value).toFixed(1)}%
      </span>
      <span className="text-muted-foreground">{suffix}</span>
    </span>
  );
}

/** Compact stat used inside the revenue card footer. */
export function MiniStat({
  label,
  value,
  delta,
  loading,
}: {
  label: string;
  value: string;
  delta?: number | null;
  loading?: boolean;
}) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      {loading ? (
        <div className="mt-1.5 h-6 w-16 animate-pulse rounded bg-muted" />
      ) : (
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-lg font-semibold tracking-tight">{value}</span>
          {delta !== undefined && delta !== null && Number.isFinite(delta) && (
            <span
              className={cn(
                "text-[11px] font-medium",
                delta >= 0 ? "text-emerald-700" : "text-destructive",
              )}
            >
              {delta >= 0 ? "+" : "−"}
              {Math.abs(delta).toFixed(0)}%
            </span>
          )}
        </div>
      )}
    </div>
  );
}