"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useProducts, useDeleteProduct, useSetProductActive } from "@/lib/hooks/use-products";
import type { Product } from "@/types/product";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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
import {
  PlusSignIcon,
  Delete02Icon,
  PencilEdit01Icon,
} from "@hugeicons/core-free-icons";

type SortKey = "newest" | "name" | "price-asc" | "price-desc" | "stock-asc" | "stock-desc";

const selectClass =
  "h-9 rounded-md border border-input bg-input/20 px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

export default function ProductsPage() {
  const { data: products, isPending, error } = useProducts();
  const deleteProduct = useDeleteProduct();
  const setActive = useSetProductActive();
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState<"all" | "visible" | "hidden">("all");
  const [sort, setSort] = useState<SortKey>("newest");

  // The backend list has no sort or price-range parameters, so sorting and
  // filtering happen here on the full list.
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = (products ?? []).filter((p) => {
      if (visibility === "visible" && !p.isActive) return false;
      if (visibility === "hidden" && p.isActive) return false;
      if (q && !`${p.name} ${p.categoryName}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const price = (p: Product) => p.discountPrice ?? p.price;
    return [...filtered].sort((a, b) => {
      switch (sort) {
        case "name":
          return a.name.localeCompare(b.name);
        case "price-asc":
          return price(a) - price(b);
        case "price-desc":
          return price(b) - price(a);
        case "stock-asc":
          return a.stockQty - b.stockQty;
        case "stock-desc":
          return b.stockQty - a.stockQty;
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
  }, [products, search, visibility, sort]);

  function toggleActive(product: Product, active: boolean) {
    setActive.mutate(
      { id: product.id, active },
      {
        onSuccess: () =>
          active
            ? toast.success(`"${product.name}" is now visible on the storefront`)
            : toast.error(`"${product.name}" is now hidden from the storefront`),
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to update visibility"),
      },
    );
  }

  if (isPending)
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-6 w-24 rounded-md bg-muted/70 animate-pulse" />
          <div className="h-8 w-28 rounded-md bg-muted/70 animate-pulse" />
        </div>
        <TableSkeleton
          columns={["w-10", "w-40", "w-28", "w-20", "w-16", "w-16", "w-16"]}
          rows={7}
        />
      </div>
    );
  if (error)
    return <p className="text-sm text-destructive">Failed to load products.</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Products</h1>
        <Link href="/products/new">
          <Button size="sm">
            <HugeiconsIcon icon={PlusSignIcon} size={16} />
            Add Product
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or category"
          className="w-56"
        />
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value as typeof visibility)}
          className={selectClass}
          aria-label="Filter by visibility"
        >
          <option value="all">All products</option>
          <option value="visible">Visible on storefront</option>
          <option value="hidden">Hidden</option>
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className={selectClass}
          aria-label="Sort products"
        >
          <option value="newest">Newest first</option>
          <option value="name">Name A–Z</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="stock-asc">Stock: low to high</option>
          <option value="stock-desc">Stock: high to low</option>
        </select>
        <span className="text-xs text-muted-foreground">
          {shown.length} of {products?.length ?? 0}
        </span>
      </div>

      <div className="bg-card border border-border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Visible</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Featured</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((product) => {
              const totalStock = product.stockQty;
              return (
                <TableRow key={product.id} className={product.isActive ? undefined : "opacity-60"}>
                  <TableCell>
                    <Switch
                      checked={product.isActive}
                      disabled={setActive.isPending}
                      onCheckedChange={(checked) => toggleActive(product, checked)}
                      aria-label={product.isActive ? "Hide product" : "Show product"}
                    />
                  </TableCell>
                  <TableCell className="font-medium">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {product.name}
                      {!product.isActive && <Badge variant="outline">Hidden</Badge>}
                      {product.isPreorder && <Badge variant="secondary">Pre-order</Badge>}
                    </div>
                  </TableCell>
                  <TableCell>{product.categoryName}</TableCell>
                  <TableCell>
                    {product.discountPrice ? (
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-foreground">
                          ৳{product.discountPrice.toLocaleString()}
                        </span>
                        <span className="text-xs text-muted-foreground line-through">
                          ৳{product.price.toLocaleString()}
                        </span>
                      </div>
                    ) : (
                      `৳${product.price.toLocaleString()}`
                    )}
                  </TableCell>
                  <TableCell>
                    {totalStock === 0 ? (
                      product.isPreorder ? (
                        <span className="text-xs text-muted-foreground">Pre-order only</span>
                      ) : (
                        <Badge variant="destructive">Out of stock</Badge>
                      )
                    ) : totalStock < 5 ? (
                      <Badge
                        variant="outline"
                        className="text-destructive border-destructive"
                      >
                        {totalStock} left
                      </Badge>
                    ) : (
                      totalStock
                    )}
                  </TableCell>
                  <TableCell>
                    {product.isFeatured ? <Badge>Featured</Badge> : "—"}
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Link href={`/products/${product.id}/edit`}>
                      <Button size="icon" variant="ghost">
                        <HugeiconsIcon icon={PencilEdit01Icon} size={16} />
                      </Button>
                    </Link>
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Delete product"
                      onClick={() => setProductToDelete(product)}
                    >
                      <HugeiconsIcon
                        icon={Delete02Icon}
                        size={16}
                        className="text-destructive"
                      />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={!!productToDelete}
        onOpenChange={(open) => {
          if (!open) setProductToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2} />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{productToDelete?.name}
              &quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteProduct.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteProduct.isPending}
              onClick={() => {
                if (!productToDelete) return;
                deleteProduct.mutate(productToDelete.id, {
                  onSuccess: () => {
                    toast.error(
                      `Product "${productToDelete.name}" deleted successfully`,
                      {
                        icon: (
                          <HugeiconsIcon
                            icon={Delete02Icon}
                            size={16}
                            strokeWidth={2}
                            className="size-4 text-destructive shrink-0"
                          />
                        ),
                      },
                    );
                    setProductToDelete(null);
                  },
                  onError: (err) => {
                    toast.error(
                      err instanceof Error
                        ? err.message
                        : "Failed to delete product",
                    );
                  },
                });
              }}
            >
              {deleteProduct.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}