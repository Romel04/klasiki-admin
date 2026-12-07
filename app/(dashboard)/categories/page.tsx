"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useCategories, useDeleteCategory, useSetCategoryActive } from "@/lib/hooks/use-categories";
import { useProducts } from "@/lib/hooks/use-products";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Folder01Icon,
  ArrowRight01Icon,
  ArrowDown01Icon,
} from "@hugeicons/core-free-icons";

export default function CategoriesPage() {
  const { data: categories, isPending, error } = useCategories();
  const { data: products } = useProducts();
  const deleteCategory = useDeleteCategory();
  const setActive = useSetCategoryActive();
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [hideTarget, setHideTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
    isParent: boolean;
  } | null>(null);

  function applyActive(id: string, name: string, active: boolean) {
    setActive.mutate(
      { id, active },
      {
        onSuccess: () => {
          if (active) toast.success(`"${name}" is now visible on the storefront`);
          else toast.error(`"${name}" is now hidden from the storefront`);
          setHideTarget(null);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to update visibility"),
      },
    );
  }

  // Showing is instant; hiding asks first because it also hides every product
  // in the category.
  function handleToggle(id: string, name: string, active: boolean) {
    if (active) applyActive(id, name, true);
    else setHideTarget({ id, name });
  }

  if (isPending)
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="h-6 w-28 rounded-md bg-muted/70 animate-pulse" />
            <div className="h-3.5 w-64 rounded-full bg-muted/70 animate-pulse" />
          </div>
          <div className="h-8 w-32 rounded-md bg-muted/70 animate-pulse" />
        </div>
        <TableSkeleton
          columns={["w-10", "w-36", "w-24", "w-16", "w-48", "w-20"]}
          rows={8}
        />
      </div>
    );
  if (error)
    return (
      <p className="text-sm text-destructive">Failed to load categories.</p>
    );

  // Separate parents and group children
  const topLevelCategories = categories?.filter((c) => !c.parentId) || [];
  const subcategoryMap = new Map<string, typeof categories>();

  categories?.forEach((c) => {
    if (c.parentId) {
      const list = subcategoryMap.get(c.parentId) || [];
      list.push(c);
      subcategoryMap.set(c.parentId, list);
    }
  });

  // Calculate product counts per category
  function getProductCount(catId: string): number {
    if (!products) return 0;
    // Count products directly in this category or in its subcategories if it's a parent
    const subIds = subcategoryMap.get(catId)?.map((sub) => sub.id) || [];
    const allIds = [catId, ...subIds];
    return products.filter((p) => allIds.includes(p.categoryId)).length;
  }

  const parentIdsWithChildren = topLevelCategories
    .filter((p) => (subcategoryMap.get(p.id)?.length ?? 0) > 0)
    .map((p) => p.id);
  const allCollapsed =
    parentIdsWithChildren.length > 0 &&
    parentIdsWithChildren.every((id) => collapsedIds.has(id));

  function toggleParent(id: string) {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setCollapsedIds(allCollapsed ? new Set() : new Set(parentIdsWithChildren));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold">Categories</h1>
          <p className="text-xs text-muted-foreground">
            Manage product collections, parent categories, and nested
            subcategories.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {parentIdsWithChildren.length > 0 && (
            <Button type="button" size="sm" variant="outline" onClick={toggleAll}>
              <HugeiconsIcon
                icon={allCollapsed ? ArrowDown01Icon : ArrowRight01Icon}
                size={15}
              />
              {allCollapsed ? "Expand All" : "Collapse All"}
            </Button>
          )}
          <Link href="/categories/new">
            <Button size="sm">
              <HugeiconsIcon icon={PlusSignIcon} size={16} />
              Add Category
            </Button>
          </Link>
        </div>
      </div>

      <div className="bg-card border border-border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Visible</TableHead>
              <TableHead className="w-[300px]">Name</TableHead>
              {/* <TableHead>Slug</TableHead> */}
              <TableHead>Type</TableHead>
              <TableHead>Products</TableHead>
              <TableHead className="max-w-[280px]">Description</TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {topLevelCategories.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-8 text-sm text-muted-foreground"
                >
                  No categories found. Click &quot;Add Category&quot; to create
                  your first one.
                </TableCell>
              </TableRow>
            ) : (
              topLevelCategories.map((parent) => {
                const children = subcategoryMap.get(parent.id) || [];
                const productCount = getProductCount(parent.id);

                return (
                  <TableRowGroup
                    key={parent.id}
                    parent={parent}
                    subcategories={children}
                    productCount={productCount}
                    isCollapsed={collapsedIds.has(parent.id)}
                    onToggleCollapse={() => toggleParent(parent.id)}
                    onDelete={(id, name, isParent) =>
                      setDeleteTarget({ id, name, isParent })
                    }
                    onToggle={handleToggle}
                    togglePending={setActive.isPending}
                  />
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={!!hideTarget}
        onOpenChange={(open) => {
          if (!open) setHideTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hide Category</AlertDialogTitle>
            <AlertDialogDescription>
              Hide &quot;{hideTarget?.name}&quot; from the storefront? Its products will be hidden
              from the storefront too. You can show it again any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={setActive.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={setActive.isPending}
              onClick={() => hideTarget && applyActive(hideTarget.id, hideTarget.name, false)}
            >
              {setActive.isPending ? "Hiding..." : "Hide"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2} />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete Category</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteTarget?.name}&quot;?
              {deleteTarget?.isParent
                ? " Nested subcategories will be unlinked."
                : " This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteCategory.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteCategory.isPending}
              onClick={() => {
                if (!deleteTarget) return;
                deleteCategory.mutate(deleteTarget.id, {
                  onSuccess: () => {
                    toast.error(
                      `Category "${deleteTarget.name}" deleted successfully`,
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
                    setDeleteTarget(null);
                  },
                  onError: (err) => {
                    toast.error(
                      err instanceof Error
                        ? err.message
                        : "Failed to delete category",
                    );
                  },
                });
              }}
            >
              {deleteCategory.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

interface TableRowGroupProps {
  parent: import("@/types/category").Category;
  subcategories: import("@/types/category").Category[];
  productCount: number;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onDelete: (id: string, name: string, isParent: boolean) => void;
  onToggle: (id: string, name: string, active: boolean) => void;
  togglePending: boolean;
}

function TableRowGroup({
  parent,
  subcategories,
  productCount,
  isCollapsed,
  onToggleCollapse,
  onDelete,
  onToggle,
  togglePending,
}: TableRowGroupProps) {
  return (
    <>
      {/* Parent Row */}
      <TableRow className={`bg-muted/20 font-medium ${parent.isActive === false ? "opacity-60" : ""}`}>
        <TableCell>
          <Switch
            checked={parent.isActive !== false}
            disabled={togglePending}
            onCheckedChange={(checked) => onToggle(parent.id, parent.name, checked)}
            aria-label={parent.isActive === false ? "Show category" : "Hide category"}
          />
        </TableCell>
        <TableCell className="font-semibold text-foreground">
          <div className="flex items-center gap-1.5">
            {subcategories.length > 0 ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={onToggleCollapse}
                aria-expanded={!isCollapsed}
                aria-label={isCollapsed ? `Expand ${parent.name}` : `Collapse ${parent.name}`}
                className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
              >
                <HugeiconsIcon
                  icon={isCollapsed ? ArrowRight01Icon : ArrowDown01Icon}
                  size={14}
                />
              </Button>
            ) : (
              <span className="inline-block w-6 shrink-0" />
            )}
            <HugeiconsIcon
              icon={Folder01Icon}
              size={16}
              className="text-primary shrink-0"
            />
            <span>{parent.name}</span>
            {parent.isActive === false && <Badge variant="outline">Hidden</Badge>}
          </div>
        </TableCell>
        {/* <TableCell className="text-xs font-mono text-muted-foreground">
          /{parent.slug}
        </TableCell> */}
        <TableCell>
          <Badge variant="outline" className="bg-background text-[11px]">
            {subcategories.length}{" "}
            {subcategories.length === 1 ? "subcategory" : "subcategories"}
          </Badge>
        </TableCell>
        <TableCell className="text-xs text-muted-foreground">
          {productCount} {productCount === 1 ? "product" : "products"}
        </TableCell>
        <TableCell className="text-xs text-muted-foreground truncate max-w-[280px]">
          {parent.description || "—"}
        </TableCell>
        <TableCell className="text-right space-x-1">
          <Link href={`/categories/new?parentId=${parent.id}`}>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-primary hover:text-primary"
              title="Add subcategory"
            >
              <HugeiconsIcon icon={PlusSignIcon} size={14} />
              <span className="hidden sm:inline">Add Sub</span>
            </Button>
          </Link>
          <Link href={`/categories/${parent.id}/edit`}>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              title="Edit"
            >
              <HugeiconsIcon icon={PencilEdit01Icon} size={15} />
            </Button>
          </Link>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="Delete"
            onClick={() => onDelete(parent.id, parent.name, true)}
          >
            <HugeiconsIcon
              icon={Delete02Icon}
              size={15}
              className="text-destructive"
            />
          </Button>
        </TableCell>
      </TableRow>

      {/* Subcategory Rows */}
      {!isCollapsed &&
        subcategories.map((child) => (
        <TableRow key={child.id} className={`hover:bg-muted/30 ${child.isActive === false ? "opacity-60" : ""}`}>
          <TableCell>
            <Switch
              checked={child.isActive !== false}
              disabled={togglePending}
              onCheckedChange={(checked) => onToggle(child.id, child.name, checked)}
              aria-label={child.isActive === false ? "Show category" : "Hide category"}
            />
          </TableCell>
          <TableCell className="pl-8">
            <div className="flex items-center gap-2 text-sm text-foreground/90">
              <span className="text-muted-foreground/60 select-none">↳</span>
              <span>{child.name}</span>
              {child.isActive === false && <Badge variant="outline">Hidden</Badge>}
            </div>
          </TableCell>
          {/* <TableCell className="text-xs font-mono text-muted-foreground">
            /{child.slug}
          </TableCell> */}
          <TableCell>
            <span className="text-[11px] text-muted-foreground">
              Under {parent.name}
            </span>
          </TableCell>
          <TableCell className="text-xs text-muted-foreground">—</TableCell>
          <TableCell className="text-xs text-muted-foreground truncate max-w-[280px]">
            {child.description || "—"}
          </TableCell>
          <TableCell className="text-right space-x-1">
            <Link href={`/categories/${child.id}/edit`}>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                title="Edit"
              >
                <HugeiconsIcon icon={PencilEdit01Icon} size={15} />
              </Button>
            </Link>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              title="Delete"
              onClick={() => onDelete(child.id, child.name, false)}
            >
              <HugeiconsIcon
                icon={Delete02Icon}
                size={15}
                className="text-destructive"
              />
            </Button>
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}