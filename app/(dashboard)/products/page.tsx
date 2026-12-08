"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useProducts, useProduct, useDeleteProduct, useSetProductActive } from "@/lib/hooks/use-products";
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
  Search01Icon,
  PackageIcon,
} from "@hugeicons/core-free-icons";

type SortKey = "newest" | "name" | "price-asc" | "price-desc" | "stock-asc" | "stock-desc";
type QuickFilter = "all" | "low-stock" | "out-of-stock" | "preorder" | "featured";

const LOW_STOCK_THRESHOLD = 5; // keep in sync with the dashboard

const QUICK_FILTERS: { value: QuickFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "low-stock", label: "Low stock" },
  { value: "out-of-stock", label: "Out of stock" },
  { value: "preorder", label: "Pre-order" },
  { value: "featured", label: "Featured" },
];

// Same rules as the dashboard card for "low-stock", so the two counts agree.
function matchesQuickFilter(p: Product, filter: QuickFilter) {
  switch (filter) {
    case "low-stock":
      return p.isActive && !p.isPreorder && p.stockQty < LOW_STOCK_THRESHOLD;
    case "out-of-stock":
      return p.stockQty === 0 && !p.isPreorder;
    case "preorder":
      return p.isPreorder;
    case "featured":
      return p.isFeatured;
    default:
      return true;
  }
}

const selectClass =
  "h-9 rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

function ProductThumbnail({ product }: { product: Product }) {
  const inlineUrl = product.images?.[0]?.url;
  const { data: detail } = useProduct(inlineUrl ? "" : product.id);
  const thumbUrl = inlineUrl ?? detail?.images?.[0]?.url;

  return (
    <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted">
      {thumbUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbUrl}
          alt={product.name}
          className="h-full w-full object-cover"
        />
      ) : (
        <HugeiconsIcon
          icon={PackageIcon}
          size={16}
          className="text-muted-foreground"
        />
      )}
    </div>
  );
}

// useSearchParams needs a Suspense boundary, otherwise `next build` fails.
export default function ProductsPage() {
  return (
    <Suspense>
      <ProductsView />
    </Suspense>
  );
}

function ProductsView() {
  const router = useRouter();
  const param = useSearchParams().get("filter");
  const quickFilter = QUICK_FILTERS.find((f) => f.value === param)?.value ?? "all";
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
      if (!matchesQuickFilter(p, quickFilter)) return false;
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
  }, [products, search, visibility, quickFilter, sort]);

  function setQuickFilter(filter: QuickFilter) {
    router.replace(filter === "all" ? "/products" : `/products?filter=${filter}`, { scroll: false });
  }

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

  const totalCount = products?.length ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Products</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {totalCount} {totalCount === 1 ? "product" : "products"} in the catalog
          </p>
        </div>
        <Link href="/products/new">
          <Button size="sm">
            <HugeiconsIcon icon={PlusSignIcon} size={16} />
            Add Product
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-56">
          <HugeiconsIcon
            icon={Search01Icon}
            size={15}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or category"
            className="h-9 bg-card pl-8"
          />
        </div>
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

        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={quickFilter === f.value}
              onClick={() => setQuickFilter(quickFilter === f.value ? "all" : f.value)}
              className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 ${
                quickFilter === f.value
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              }`}
            >
              {f.label} ({(products ?? []).filter((p) => matchesQuickFilter(p, f.value)).length})
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Visible</TableHead>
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
                    <div className="flex items-center gap-3">
                      <ProductThumbnail product={product} />
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{product.name}</span>
                        {!product.isActive && <Badge variant="outline">Hidden</Badge>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{product.categoryName}</TableCell>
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
                    <div className="flex flex-col items-start gap-1">
                      {totalStock === 0 ? (
                        !product.isPreorder && (
                          <span className="inline-flex items-center rounded-full bg-destructive/12 px-2.5 py-0.5 text-xs font-medium text-destructive">
                            Out of stock
                          </span>
                        )
                      ) : totalStock < LOW_STOCK_THRESHOLD ? (
                        <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          {totalStock} left
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                          {totalStock}
                        </span>
                      )}
                      {product.isPreorder && (
                        <Badge variant="secondary">Pre-order</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {product.isFeatured ? (
                      <div className="flex items-center gap-1.5">
                        <Badge>Featured</Badge>
                        <span className="text-sm leading-none text-amber-500" aria-hidden="true">
                          ★
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link href={`/products/${product.id}/edit`}>
                        <Button size="icon-sm" variant="outline" title="Edit product">
                          <HugeiconsIcon icon={PencilEdit01Icon} size={15} />
                        </Button>
                      </Link>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        title="Delete product"
                        onClick={() => setProductToDelete(product)}
                      >
                        <HugeiconsIcon
                          icon={Delete02Icon}
                          size={15}
                          className="text-destructive"
                        />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                  No products match these filters.
                </TableCell>
              </TableRow>
            )}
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