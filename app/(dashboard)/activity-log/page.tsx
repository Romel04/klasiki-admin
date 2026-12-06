"use client";

import { useState } from "react";
import { useActivityLogs } from "@/lib/hooks/use-activity-log";
import { ActivityActionBadge } from "@/components/activity-log/activity-action-badge";
import { humanizeEntity } from "@/types/activity-log";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const PAGE_SIZE = 20;

// The `entity` filter takes the backend's own names.
const ENTITY_OPTIONS = ["products", "categories", "orders", "users", "reviews", "districts"];

const selectClass =
  "h-9 rounded-md border border-input bg-input/20 px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

function formatWhen(iso: string): string {
  const d = new Date(iso);
  const diffMin = Math.round((Date.now() - d.getTime()) / 60_000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const hours = Math.round(diffMin / 60);
  if (hours < 24) return `${hours}h ago`;
  return d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

export default function ActivityLogPage() {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data, isPending, isFetching, error } = useActivityLogs({
    page,
    limit: PAGE_SIZE,
    entity: entity || undefined,
    from: from || undefined,
    to: to || undefined,
  });

  // Any filter change goes back to page 1.
  function change<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setPage(1);
    };
  }

  const filtersActive = !!(entity || from || to);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Activity Log</h1>
        <p className="text-sm text-muted-foreground">
          Every change made from the admin, newest first.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-xs text-muted-foreground">
          Area
          <select
            value={entity}
            onChange={(e) => change(setEntity)(e.target.value)}
            className={`${selectClass} block`}
          >
            <option value="">All areas</option>
            {ENTITY_OPTIONS.map((e) => (
              <option key={e} value={e}>
                {humanizeEntity(e)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs text-muted-foreground">
          From
          <Input type="date" value={from} onChange={(e) => change(setFrom)(e.target.value)} className="block w-40" />
        </label>
        <label className="space-y-1 text-xs text-muted-foreground">
          To
          <Input type="date" value={to} onChange={(e) => change(setTo)(e.target.value)} className="block w-40" />
        </label>
        {filtersActive && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEntity("");
              setFrom("");
              setTo("");
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {isPending ? (
        <TableSkeleton columns={["w-28", "w-20", "w-24", "w-48", "w-16"]} rows={8} />
      ) : error ? (
        <p className="text-sm text-destructive">Failed to load activity log.</p>
      ) : data.entries.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {filtersActive ? "No activity matches these filters." : "No activity recorded yet."}
        </div>
      ) : (
        <>
          <div className={`bg-card border border-border rounded-md ${isFetching ? "opacity-70" : ""}`}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Who</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>What</TableHead>
                  <TableHead>Detail</TableHead>
                  <TableHead className="text-right">When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.entries.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <div className="font-medium">{log.actorName}</div>
                      {log.actorRole && (
                        <div className="text-xs text-muted-foreground capitalize">{log.actorRole}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <ActivityActionBadge action={log.action} />
                    </TableCell>
                    <TableCell>
                      {humanizeEntity(log.entity)}
                      {log.entityId ? ` #${log.entityId}` : ""}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground" title={log.detail}>
                      {log.detail ?? "—"}
                    </TableCell>
                    <TableCell
                      className="text-right text-xs text-muted-foreground whitespace-nowrap"
                      title={new Date(log.createdAt).toLocaleString()}
                    >
                      {formatWhen(log.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-xs text-muted-foreground">
              Page {data.page} of {data.totalPages} · {data.total} entries
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}