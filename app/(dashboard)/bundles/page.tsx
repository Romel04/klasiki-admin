"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useBundles, useCreateBundlePair, useDeleteBundlePair } from "@/lib/hooks/use-bundles";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon } from "@hugeicons/core-free-icons";
import type { Product } from "@/types/product";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50";

const price = (p: Product) => `৳${(p.discountPrice ?? p.price).toLocaleString()}`;

export default function BundlesPage() {
  const { data, isPending, error, refetch } = useBundles();
  const add = useCreateBundlePair();
  const remove = useDeleteBundlePair();
  const [mainId, setMainId] = useState("");
  const [otherId, setOtherId] = useState("");

  const products = data?.products ?? [];
  const bundles = data?.bundles ?? [];
  const taken = bundles.find((b) => b.product.id === mainId)?.bundledIds ?? [];
  const options = products.filter((p) => p.id !== mainId && !taken.includes(p.id));

  function handleAdd() {
    add.mutate(
      { productId: mainId, bundledProductId: otherId },
      {
        onSuccess: () => {
          setOtherId("");
          toast.success("Added to bundle");
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to add to bundle"),
      },
    );
  }

  function handleRemove(productId: string, bundledProductId: string) {
    remove.mutate(
      { productId, bundledProductId },
      {
        onSuccess: () => toast.success("Removed from bundle"),
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to remove from bundle"),
      },
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Bundles</h1>
        <p className="text-sm text-muted-foreground">
          Every product that has other products bundled with it.
        </p>
      </div>

      {isPending ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading bundles">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      ) : error && !data ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-card p-5">
          <p className="text-sm text-destructive">Failed to load bundles.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 text-sm font-semibold">Add to a bundle</h2>
            <div className="grid items-end gap-3 md:grid-cols-[1fr_1fr_auto]">
              <div className="space-y-1.5">
                <Label htmlFor="bundle-main">Main product</Label>
                <select
                  id="bundle-main"
                  className={selectClass}
                  value={mainId}
                  onChange={(e) => {
                    setMainId(e.target.value);
                    setOtherId("");
                  }}
                >
                  <option value="">Choose a product</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {price(p)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bundle-other">Bundle with</Label>
                <select
                  id="bundle-other"
                  className={selectClass}
                  value={otherId}
                  disabled={!mainId}
                  onChange={(e) => setOtherId(e.target.value)}
                >
                  <option value="">Choose a product</option>
                  {options.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {price(p)}
                    </option>
                  ))}
                </select>
              </div>
              <Button size="lg" className="h-9" disabled={!mainId || !otherId || add.isPending} onClick={handleAdd}>
                {add.isPending ? "Adding..." : "Add"}
              </Button>
            </div>
          </section>

          {!data?.listSeen ? (
            <p className="text-sm text-destructive">
              The server didn&apos;t send a bundle list for any product, so existing bundles can&apos;t be shown.
            </p>
          ) : bundles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No bundles yet.
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {bundles.map(({ product, bundledIds }) => (
                <section key={product.id} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold">{product.name}</h2>
                      <p className="text-xs text-muted-foreground">
                        {price(product)}
                        {product.isActive ? "" : " · hidden from storefront"}
                      </p>
                    </div>
                    <Link href={`/products/${product.id}/edit`} className="shrink-0 text-xs underline">
                      Edit product
                    </Link>
                  </div>
                  <p className="mb-1 mt-4 text-xs text-muted-foreground">Bundled with</p>
                  <ul className="divide-y divide-border rounded-md border border-border">
                    {bundledIds.map((id) => {
                      const item = products.find((p) => p.id === id);
                      const name = item?.name ?? `Product #${id}`;
                      return (
                        <li key={id} className="flex items-center justify-between gap-3 px-3 py-2">
                          <span className="min-w-0 truncate text-sm">
                            {name}
                            {item && <span className="text-muted-foreground"> — {price(item)}</span>}
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Remove ${name} from ${product.name}`}
                            disabled={remove.isPending}
                            onClick={() => handleRemove(product.id, id)}
                          >
                            <HugeiconsIcon icon={Delete02Icon} size={14} className="text-destructive" />
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}