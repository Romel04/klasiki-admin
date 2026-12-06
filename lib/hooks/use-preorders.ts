import { useMemo } from "react";
import { useOrders } from "@/lib/hooks/use-orders";
import { useProducts } from "@/lib/hooks/use-products";
import type { Order } from "@/types/order";

// There is no separate pre-order resource on the backend: a pre-order is a
// normal order that contains a product flagged `is_preorder`. This joins the
// orders list with the products list to find them (order items don't carry
// the flag themselves).
export function usePreorderProductIds() {
  const { data: products } = useProducts();
  return useMemo(() => new Set((products ?? []).filter((p) => p.isPreorder).map((p) => p.id)), [products]);
}

export function isPreorderOrder(order: Order, preorderProductIds: Set<string>): boolean {
  return order.items.some((i) => preorderProductIds.has(i.productId));
}

export function usePreorderOrders() {
  const ordersQuery = useOrders();
  const productsQuery = useProducts();
  const ids = usePreorderProductIds();

  const data = useMemo(
    () => ordersQuery.data?.filter((o) => isPreorderOrder(o, ids)),
    [ordersQuery.data, ids],
  );

  return {
    data,
    isPending: ordersQuery.isPending || productsQuery.isPending,
    error: ordersQuery.error ?? productsQuery.error,
  };
}