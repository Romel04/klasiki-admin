import type { ActivityLogEntry, ActivityLogFilters, ActivityLogPage } from "@/types/activity-log";
import { apiEnvelope } from "@/lib/api/http";

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

// GET /dashboard/activity-logs — newest first, filterable by date range, user,
// action and entity. The row shape isn't documented in Swagger, so this reads
// the likely field names and falls back gracefully (e.g. "User #3" when only
// a user id comes back). If a column looks empty against live data, check one
// real row and adjust fromApi below.
interface ApiLog {
  id: number | string;
  user_id?: number | string | null;
  user?: { id?: number | string; name?: string; role?: string } | null;
  user_name?: string | null;
  action: string;
  entity: string;
  entity_id?: number | string | null;
  description?: string | null;
  details?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

function fromApi(l: ApiLog): ActivityLogEntry {
  const actorId = l.user_id ?? l.user?.id;
  const detail =
    l.description ??
    l.details ??
    (l.metadata && Object.keys(l.metadata).length > 0 ? JSON.stringify(l.metadata) : undefined);

  return {
    id: String(l.id),
    actorId: actorId != null ? String(actorId) : undefined,
    actorName: l.user?.name ?? l.user_name ?? (actorId != null ? `User #${actorId}` : "System"),
    actorRole: l.user?.role,
    action: l.action,
    entity: l.entity,
    entityId: l.entity_id != null ? String(l.entity_id) : undefined,
    detail: detail ?? undefined,
    createdAt: l.created_at,
  };
}

export async function getActivityLogs(filters: ActivityLogFilters): Promise<ActivityLogPage> {
  if (USE_MOCKS) return { entries: [], total: 0, page: 1, totalPages: 1 };

  const params = new URLSearchParams({ page: String(filters.page), limit: String(filters.limit) });
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.entity) params.set("entity", filters.entity);
  if (filters.action) params.set("action", filters.action);

  const env = await apiEnvelope<ApiLog[]>(
    `/dashboard/activity-logs?${params}`,
    {},
    "Failed to fetch activity log",
  );
  const rows = Array.isArray(env.data) ? env.data : [];
  return {
    entries: rows.map(fromApi),
    total: env.pagination?.total ?? rows.length,
    page: env.pagination?.page ?? filters.page,
    totalPages: env.pagination?.totalPages ?? 1,
  };
}