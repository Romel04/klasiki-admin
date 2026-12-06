import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getActivityLogs } from "@/lib/api/activity-log";
import type { ActivityLogFilters } from "@/types/activity-log";

export function useActivityLogs(filters: ActivityLogFilters) {
  return useQuery({
    queryKey: ["activity-logs", filters],
    queryFn: () => getActivityLogs(filters),
    // Keep the old page on screen while the next one loads.
    placeholderData: keepPreviousData,
  });
}