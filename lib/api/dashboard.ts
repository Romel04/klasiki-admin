import { apiJson } from "@/lib/api/http";
import type { OrderStatus } from "@/types/order";

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

// Response of GET /dashboard/summary (copied from a live response).
export interface DashboardSummary {
  products: {
    total: number;
    active: number;
    inactive: number;
    preorder: number;
    out_of_stock: number;
    low_stock: number;
  };
  variants: { total: number; out_of_stock: number; low_stock: number };
  categories: { total: number; active: number; inactive: number };
  orders: {
    total: number;
    by_status: Record<OrderStatus, number>;
    open_preorders: number;
    today: { count: number; revenue: number };
    this_month: { count: number; revenue: number };
  };
  reviews: { total: number; pending_approval: number };
  meta: { low_stock_threshold: number; timezone: string; revenue_excludes: string[] };
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  if (USE_MOCKS) throw new Error("The dashboard needs the real backend (turn off NEXT_PUBLIC_USE_MOCKS).");
  return apiJson<DashboardSummary>("/dashboard/summary", {}, "Failed to load dashboard numbers");
}