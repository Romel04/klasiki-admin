"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { Product } from "@/types/product";
import { useAddProductBundle, useProducts, useRemoveProductBundle } from "@/lib/hooks/use-products";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon } from "@hugeicons/core-free-icons";

// Lives inside the product <form>, so every button must be type="button".
// Changes are saved immediately, like images; "Save Product" isn't needed.
export function ProductBundlesManager({ product }: { product: Product }) {
  const { data: products, isPending, error } = useProducts();
  const add = useAddProductBundle(product.id);
  const remove = useRemoveProductBundle(product.id);
  const [selected, setSelected] = useState("");

  const bundledIds = product.bundledProductIds ?? [];
  const options = (products ?? []).filter((p) => p.id !== product.id && !bundledIds.includes(p.id));

  function handleAdd() {
    if (!selected) return;
    add.mutate(selected, {
      onSuccess: () => {
        setSelected("");
        toast.success("Added to bundle");
      },
      onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to add product to bundle"),
    });
  }

  function handleRemove(id: string) {
    remove.mutate(id, {
      onSuccess: () => toast.success("Removed from bundle"),
      onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to remove product from bundle"),
    });
  }

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <h2 className="text-sm font-semibold">Product Bundle</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Products offered alongside this one. Changes here save immediately.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="bundle-product">Add a product</Label>
        <div className="flex gap-2">
          <select
            id="bundle-product"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            disabled={isPending || !!error}
            className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            <option value="">{isPending ? "Loading products..." : "Choose a product"}</option>
            {options.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — ৳{(p.discountPrice ?? p.price).toLocaleString()}
                {p.isActive ? "" : " (hidden)"}
              </option>
            ))}
          </select>
          <Button type="button" size="lg" className="h-9" disabled={!selected || add.isPending} onClick={handleAdd}>
            {add.isPending ? "Adding..." : "Add"}
          </Button>
        </div>
        {error && <p className="text-xs text-destructive">Failed to load products.</p>}
      </div>

      {product.bundledProductIds === undefined ? (
        <p className="text-xs text-destructive">
          The server didn&apos;t send a bundle list for this product, so current bundles can&apos;t be shown.
        </p>
      ) : bundledIds.length === 0 ? (
        <p className="text-xs text-muted-foreground">No products in this bundle yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {bundledIds.map((id) => {
            const item = products?.find((p) => p.id === id);
            const name = item?.name ?? `Product #${id}`;
            return (
              <li key={id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-sm">{name}</div>
                  {item && (
                    <div className="text-xs text-muted-foreground">
                      ৳{(item.discountPrice ?? item.price).toLocaleString()}
                      {item.isActive ? "" : " · hidden from storefront"}
                    </div>
                  )}
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${name} from bundle`}
                  disabled={remove.isPending}
                  onClick={() => handleRemove(id)}
                >
                  <HugeiconsIcon icon={Delete02Icon} size={14} className="text-destructive" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}