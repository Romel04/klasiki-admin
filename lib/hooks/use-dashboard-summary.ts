import { useQuery } from "@tanstack/react-query";
import { getDashboardSummary } from "@/lib/api/dashboard";

export function useDashboardSummary() {
  // Refetch every time the dashboard is opened, so it reflects changes just made elsewhere.
  return useQuery({ queryKey: ["dashboard-summary"], queryFn: getDashboardSummary, refetchOnMount: "always" });
}