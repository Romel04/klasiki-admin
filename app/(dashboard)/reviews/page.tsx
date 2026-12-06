"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useReviews, useApproveReview, useDeleteReview } from "@/lib/hooks/use-reviews";
import { useProducts } from "@/lib/hooks/use-products";
import type { Review } from "@/types/review";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, Tick02Icon } from "@hugeicons/core-free-icons";

type Filter = "pending" | "approved" | "all";

function Stars({ rating }: { rating: number }) {
  const n = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <span aria-label={`${n} out of 5`} className="whitespace-nowrap text-sm">
      {"★".repeat(n)}
      <span className="text-muted-foreground/40">{"★".repeat(5 - n)}</span>
    </span>
  );
}

export default function ReviewsPage() {
  const { data: reviews, isPending, error } = useReviews();
  const { data: products } = useProducts();
  const approve = useApproveReview();
  const remove = useDeleteReview();
  const [filter, setFilter] = useState<Filter>("pending");
  const [toDelete, setToDelete] = useState<Review | null>(null);

  const productName = useMemo(() => {
    const map = new Map<string, string>();
    products?.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [products]);

  const pendingCount = reviews?.filter((r) => !r.isApproved).length ?? 0;

  const shown = useMemo(() => {
    const list = (reviews ?? []).filter((r) =>
      filter === "all" ? true : filter === "approved" ? r.isApproved : !r.isApproved,
    );
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [reviews, filter]);

  if (isPending)
    return (
      <div className="space-y-4">
        <div className="h-6 w-24 rounded-md bg-muted/70 animate-pulse" />
        <TableSkeleton columns={["w-28", "w-28", "w-20", "w-56", "w-20", "w-24"]} rows={6} />
      </div>
    );
  if (error) return <p className="text-sm text-destructive">Failed to load reviews.</p>;

  function handleApprove(r: Review) {
    approve.mutate(r.id, {
      onSuccess: () => toast.success(`Review by ${r.reviewerName} approved — it is now public`),
      onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to approve review"),
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Reviews</h1>
        <p className="text-xs text-muted-foreground">
          New reviews are held here until you approve them. Only approved reviews show on the storefront.
        </p>
      </div>

      <div className="flex gap-1.5">
        {(
          [
            ["pending", `Awaiting approval (${pendingCount})`],
            ["approved", "Approved"],
            ["all", "All"],
          ] as [Filter, string][]
        ).map(([key, label]) => (
          <Button
            key={key}
            size="sm"
            variant={filter === key ? "default" : "outline"}
            onClick={() => setFilter(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {filter === "pending" ? "No reviews are waiting for approval." : "No reviews here yet."}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reviewer</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Comment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <div className="font-medium">{r.reviewerName}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{productName.get(r.productId) ?? `Product #${r.productId}`}</TableCell>
                  <TableCell>
                    <Stars rating={r.rating} />
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <p className="whitespace-pre-wrap text-sm">{r.comment || "—"}</p>
                    {r.imageUrls.length > 0 && (
                      <div className="mt-2 flex gap-1.5">
                        {r.imageUrls.map((url) => (
                          <a key={url} href={url} target="_blank" rel="noreferrer">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt="" className="size-12 rounded border border-border object-cover" />
                          </a>
                        ))}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {r.isApproved ? <Badge>Approved</Badge> : <Badge variant="outline">Pending</Badge>}
                  </TableCell>
                  <TableCell className="text-right space-x-1 whitespace-nowrap">
                    {!r.isApproved && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={approve.isPending}
                        onClick={() => handleApprove(r)}
                      >
                        <HugeiconsIcon icon={Tick02Icon} size={14} />
                        Approve
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" title="Delete review" onClick={() => setToDelete(r)}>
                      <HugeiconsIcon icon={Delete02Icon} size={16} className="text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2} />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete Review</AlertDialogTitle>
            <AlertDialogDescription>
              Delete the review by {toDelete?.reviewerName}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={remove.isPending}
              onClick={() => {
                if (!toDelete) return;
                remove.mutate(toDelete.id, {
                  onSuccess: () => {
                    toast.error("Review deleted");
                    setToDelete(null);
                  },
                  onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete review"),
                });
              }}
            >
              {remove.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}